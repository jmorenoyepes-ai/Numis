'use client';

import React, { useEffect, useRef, useState } from 'react';

export interface SpotlightCardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  glowColor?: string;
}

/**
 * Interactive mouse-tracking spotlight card inspired by Aceternity / Magic UI.
 */
export function SpotlightCard({
  children,
  className = '',
  style,
  glowColor = 'rgba(224, 122, 79, 0.18)',
  ...rest
}: SpotlightCardProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [hovered, setHovered] = useState(false);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    setPos({ x: e.clientX - rect.left, y: e.clientY - rect.top });
  };

  return (
    <div
      ref={ref}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className={`card spotlight-card ${className}`}
      style={{ position: 'relative', overflow: 'hidden', ...style }}
      {...rest}
    >
      <div
        aria-hidden="true"
        style={{
          pointerEvents: 'none',
          position: 'absolute',
          inset: -1,
          borderRadius: 'inherit',
          opacity: hovered ? 1 : 0,
          transition: 'opacity 260ms ease',
          background: `radial-gradient(460px circle at ${pos.x}px ${pos.y}px, ${glowColor}, transparent 45%)`,
        }}
      />
      <div style={{ position: 'relative', zIndex: 1 }}>{children}</div>
    </div>
  );
}

export interface NumberTickerProps {
  value: number;
  prefix?: string;
  suffix?: string;
  formatCop?: boolean;
  durationMs?: number;
}

/**
 * Smooth ease-out animated number counter triggered when entering the viewport.
 */
export function NumberTicker({
  value,
  prefix = '',
  suffix = '',
  formatCop = false,
  durationMs = 950,
}: NumberTickerProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const [display, setDisplay] = useState(value);
  const prevRef = useRef(0);

  useEffect(() => {
    const startVal = prevRef.current;
    prevRef.current = value;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      return;
    }

    let startTs = 0;
    let raf = 0;

    const step = (ts: number) => {
      if (!startTs) startTs = ts;
      const t = Math.min(1, (ts - startTs) / durationMs);
      const eased = 1 - Math.pow(1 - t, 3);
      const next = Math.round(startVal + (value - startVal) * eased);
      setDisplay(next);
      if (t < 1) {
        raf = requestAnimationFrame(step);
      } else {
        setDisplay(value);
      }
    };

    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value, durationMs]);

  const formatted = formatCop
    ? new Intl.NumberFormat('es-CO').format(Math.abs(display))
    : String(display);

  return (
    <span ref={ref} className="tabular-nums">
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
}

export interface RevealProps {
  children: React.ReactNode;
  delayMs?: number;
  className?: string;
  style?: React.CSSProperties;
}

/**
 * Scroll-triggered blur + translate reveal via IntersectionObserver.
 */
export function Reveal({ children, delayMs = 0, className = '', style }: RevealProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.12 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={`blur-reveal ${visible ? 'is-visible' : ''} ${className}`}
      style={{ transitionDelay: `${delayMs}ms`, ...style }}
    >
      {children}
    </div>
  );
}

/**
 * Rotating luminous border beam inspired by Magic UI BorderBeam.
 */
export function BorderBeamOverlay() {
  return (
    <div aria-hidden="true" className="border-beam-wrap">
      <div className="border-beam-spinner" />
    </div>
  );
}

export interface TiltGlareCardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  accentGradient?: string;
}

/**
 * 3D Perspective Tilt + Metallic Glare Card inspired by Aceternity 3D Card & ReactBits.
 */
export function TiltGlareCard({
  children,
  className = '',
  style,
  accentGradient = 'linear-gradient(135deg, rgba(240, 147, 105, 0.22), rgba(255, 253, 249, 0.05))',
  ...rest
}: TiltGlareCardProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const rx = (0.5 - py) * 10;
    const ry = (px - 0.5) * 12;
    setTilt({ rx, ry, gx: px * 100, gy: py * 100, active: true });
  };

  const handleLeave = () => {
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });
  };

  return (
    <div
      ref={ref}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      className={className}
      style={{
        position: 'relative',
        overflow: 'hidden',
        transform: `perspective(900px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) scale(${tilt.active ? 1.02 : 1})`,
        transition: tilt.active
          ? 'transform 90ms ease-out, border-color 200ms ease'
          : 'transform 420ms cubic-bezier(0.22, 1, 0.36, 1), border-color 200ms ease',
        transformStyle: 'preserve-3d',
        ...style,
      }}
      {...rest}
    >
      <div
        aria-hidden="true"
        style={{
          pointerEvents: 'none',
          position: 'absolute',
          inset: 0,
          opacity: tilt.active ? 1 : 0,
          transition: 'opacity 250ms ease',
          background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(255,255,255,0.22), transparent 55%), ${accentGradient}`,
        }}
      />
      <div style={{ position: 'relative', zIndex: 1 }}>{children}</div>
    </div>
  );
}
