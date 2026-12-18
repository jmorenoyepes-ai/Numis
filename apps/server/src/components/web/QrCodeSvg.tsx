'use client';

import React, { useMemo } from 'react';

/**
 * Pure TypeScript ISO/IEC 18004 QR Code SVG generator (Versions 1–6, Byte mode, EC Level M).
 * Generates a real, camera-scannable QR code with a protective white quiet zone even in dark mode.
 */

interface VersionSpec {
  version: number;
  size: number;
  dataBytes: number;
  /** Error-correction codewords per block. */
  ecBytes: number;
  /** Data is split into this many equal blocks, each with its own error correction. */
  blocks: number;
  align: readonly number[];
}

// Versions 1..6, error correction level M (ISO/IEC 18004 table 9). V4 and up use several blocks.
const VERSIONS: readonly VersionSpec[] = [
  { version: 1, size: 21, dataBytes: 16, ecBytes: 10, blocks: 1, align: [] },
  { version: 2, size: 25, dataBytes: 28, ecBytes: 16, blocks: 1, align: [6, 18] },
  { version: 3, size: 29, dataBytes: 44, ecBytes: 26, blocks: 1, align: [6, 22] },
  { version: 4, size: 33, dataBytes: 64, ecBytes: 18, blocks: 2, align: [6, 26] },
  { version: 5, size: 37, dataBytes: 86, ecBytes: 24, blocks: 2, align: [6, 30] },
  { version: 6, size: 41, dataBytes: 108, ecBytes: 16, blocks: 4, align: [6, 34] },
];

// GF(256) with primitive polynomial 0x11D
const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) {
    GF_EXP[i] = GF_EXP[i - 255] ?? 0;
  }
})();

function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[(GF_LOG[a]! + GF_LOG[b]!) % 255]!;
}

function rsGeneratorPoly(degree: number): number[] {
  let poly = [1];
  for (let i = 0; i < degree; i++) {
    const next = new Array<number>(poly.length + 1).fill(0);
    const root = GF_EXP[i]!;
    for (let j = 0; j < poly.length; j++) {
      next[j]! ^= poly[j]!;
      next[j + 1]! ^= gfMul(poly[j]!, root);
    }
    poly = next;
  }
  return poly;
}

function rsRemainder(data: number[], ecLen: number): number[] {
  const gen = rsGeneratorPoly(ecLen);
  const res = [...data, ...new Array<number>(ecLen).fill(0)];
  for (let i = 0; i < data.length; i++) {
    const coef = res[i]!;
    if (coef !== 0) {
      for (let j = 0; j < gen.length; j++) {
        res[i + j]! ^= gfMul(gen[j]!, coef);
      }
    }
  }
  return res.slice(data.length);
}

function encodeBytes(text: string): { spec: VersionSpec; codewords: number[] } {
  const utf8 = Array.from(new TextEncoder().encode(text));
  const spec =
    VERSIONS.find((v) => utf8.length + 2 <= v.dataBytes) ?? VERSIONS[VERSIONS.length - 1]!;
  const maxBytes = spec.dataBytes - 2;
  const payload = utf8.slice(0, maxBytes);

  const bits: number[] = [];
  const pushBits = (val: number, len: number) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
  };

  pushBits(0b0100, 4); // Byte mode
  pushBits(payload.length, 8);
  for (const b of payload) pushBits(b, 8);
  pushBits(0, Math.min(4, spec.dataBytes * 8 - bits.length));
  while (bits.length % 8 !== 0) bits.push(0);

  const data: number[] = [];
  for (let i = 0; i < bits.length; i += 8) {
    let byte = 0;
    for (let j = 0; j < 8; j++) byte = (byte << 1) | (bits[i + j] ?? 0);
    data.push(byte);
  }
  const pads = [0xec, 0x11];
  let padIdx = 0;
  while (data.length < spec.dataBytes) {
    data.push(pads[padIdx % 2]!);
    padIdx++;
  }

  // Split into blocks, add error correction to each, then interleave byte by byte.
  const per = spec.dataBytes / spec.blocks;
  const dataBlocks = Array.from({ length: spec.blocks }, (_, b) => data.slice(b * per, (b + 1) * per));
  const ecBlocks = dataBlocks.map((block) => rsRemainder(block, spec.ecBytes));
  const codewords: number[] = [];
  for (let i = 0; i < per; i++) for (const block of dataBlocks) codewords.push(block[i]!);
  for (let i = 0; i < spec.ecBytes; i++) for (const block of ecBlocks) codewords.push(block[i]!);
  return { spec, codewords };
}

/** Exported for the decode test (QrCodeSvg.test.ts). */
export function buildMatrix(text: string): boolean[][] {
  const { spec, codewords } = encodeBytes(text);
  const n = spec.size;
  const modules: (boolean | null)[][] = Array.from({ length: n }, () =>
    Array<boolean | null>(n).fill(null),
  );
  const isFunc: boolean[][] = Array.from({ length: n }, () => Array<boolean>(n).fill(false));

  const setFunc = (r: number, c: number, val: boolean) => {
    if (r < 0 || c < 0 || r >= n || c >= n) return;
    modules[r]![c] = val;
    isFunc[r]![c] = true;
  };

  const placeFinder = (top: number, left: number) => {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const r = top + dr;
        const c = left + dc;
        if (r < 0 || c < 0 || r >= n || c >= n) continue;
        const inOuter = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
        const onBorder = dr === 0 || dr === 6 || dc === 0 || dc === 6;
        const inInner = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
        setFunc(r, c, inOuter && (onBorder || inInner));
      }
    }
  };

  placeFinder(0, 0);
  placeFinder(0, n - 7);
  placeFinder(n - 7, 0);

  // Alignment patterns
  for (const r of spec.align) {
    for (const c of spec.align) {
      if (isFunc[r]?.[c]) continue;
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          const val = Math.abs(dr) === 2 || Math.abs(dc) === 2 || (dr === 0 && dc === 0);
          setFunc(r + dr, c + dc, val);
        }
      }
    }
  }

  // Timing patterns
  for (let i = 8; i < n - 8; i++) {
    if (!isFunc[6]![i]) setFunc(6, i, i % 2 === 0);
    if (!isFunc[i]![6]) setFunc(i, 6, i % 2 === 0);
  }

  // Dark module & reserve format info
  setFunc(n - 8, 8, true);
  for (let i = 0; i < 9; i++) {
    if (!isFunc[8]![i]) setFunc(8, i, false);
    if (!isFunc[i]![8]) setFunc(i, 8, false);
  }
  for (let i = 0; i < 8; i++) {
    if (!isFunc[8]![n - 1 - i]) setFunc(8, n - 1 - i, false);
    if (!isFunc[n - 1 - i]![8]) setFunc(n - 1 - i, 8, false);
  }

  // Place data bits (zigzag)
  const bitStream: number[] = [];
  for (const cw of codewords) {
    for (let b = 7; b >= 0; b--) bitStream.push((cw >> b) & 1);
  }
  let bitIdx = 0;
  let up = true;
  for (let right = n - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let i = 0; i < n; i++) {
      const r = up ? n - 1 - i : i;
      for (const c of [right, right - 1]) {
        if (!isFunc[r]![c]) {
          const bit = bitStream[bitIdx++] ?? 0;
          // Mask 0: (r + c) % 2 === 0
          const masked = bit ^ ((r + c) % 2 === 0 ? 1 : 0);
          modules[r]![c] = masked === 1;
        }
      }
    }
    up = !up;
  }

  // Format info for EC Level M (00) + Mask 0 (000): 0x5412, placed MSB-first (bit 14 -> bit 0).
  const formatBits = 0b101010000010010;
  for (let i = 0; i < 15; i++) {
    const bit = ((formatBits >> (14 - i)) & 1) === 1;
    if (i < 6) modules[8]![i] = bit;
    else if (i < 8) modules[8]![i + 1] = bit;
    else modules[8]![n - 15 + i] = bit;

    if (i < 7) modules[n - 1 - i]![8] = bit;
    else if (i < 9) modules[8 - (i - 7)]![8] = bit;
    else modules[14 - i]![8] = bit;
  }

  return modules.map((row) => row.map((cell) => Boolean(cell)));
}

export interface QrCodeSvgProps {
  /** Payload string or URL to encode (up to 62 UTF-8 bytes for crisp Version 1–4 QR). */
  value: string;
  size?: number;
  fgColor?: string;
  bgColor?: string;
  label?: string;
}

export function QrCodeSvg({
  value,
  size = 176,
  fgColor = '#2B1D14',
  bgColor = '#FFFFFF',
  label = 'Código QR',
}: QrCodeSvgProps) {
  const matrix = useMemo(() => buildMatrix(value), [value]);
  const quiet = 3;
  const total = matrix.length + quiet * 2;

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${total} ${total}`}
      role="img"
      aria-label={label}
      shapeRendering="crispEdges"
      style={{ display: 'block', borderRadius: 14, background: bgColor }}
    >
      <rect x={0} y={0} width={total} height={total} fill={bgColor} />
      {matrix.map((row, r) =>
        row.map((dark, c) =>
          dark ? (
            <rect key={`${r}-${c}`} x={c + quiet} y={r + quiet} width={1} height={1} fill={fgColor} />
          ) : null,
        ),
      )}
    </svg>
  );
}
