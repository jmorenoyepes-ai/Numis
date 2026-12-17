'use client';

import React, { useEffect, useRef, useState } from 'react';

export interface SpotlightCardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  glowColor?: string;
}

/**
 * Specular Liquid Glass card with subtle cursor-reactive refraction.
 */
export function SpotlightCard({
  children,
  className = '',
  style,
  glowColor = 'rgba(224, 122, 79, 0.14)',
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
      className={`n-card ${className}`}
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
          transition: 'opacity 320ms ease',
          background: `radial-gradient(520px circle at ${pos.x}px ${pos.y}px, ${glowColor}, transparent 48%)`,
        }}
      />
      <div className="n-card-inner" style={{ position: 'relative', zIndex: 1 }}>
        {children}
      </div>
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
 * Smooth ease-out animated number counter.
 */
export function NumberTicker({
  value,
  prefix = '',
  suffix = '',
  formatCop = false,
  durationMs = 850,
}: NumberTickerProps) {
  const [display, setDisplay] = useState(value);
  const prevRef = useRef(0);

  useEffect(() => {
    const startVal = prevRef.current;
    prevRef.current = value;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    let startTs = 0;
    let raf = 0;

    const step = (ts: number) => {
      if (!startTs) startTs = ts;
      const t = Math.min(1, (ts - startTs) / durationMs);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(Math.round(startVal + (value - startVal) * eased));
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
    <span className="n-num">
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
}

export interface RevealProps {
  children: React.ReactNode;
  delayMs?: number;
  staggerIndex?: number;
  className?: string;
  style?: React.CSSProperties;
}

/**
 * Scroll reveal via IntersectionObserver toggling `is-in` on `n-reveal`.
 */
export function Reveal({
  children,
  delayMs = 0,
  staggerIndex,
  className = '',
  style,
}: RevealProps) {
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
      { threshold: 0.15 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const staggerClass = staggerIndex !== undefined ? 'n-stagger' : '';
  const mergedStyle: React.CSSProperties = {
    ...(staggerIndex !== undefined ? { ['--i' as string]: staggerIndex } : {}),
    ...(delayMs > 0 ? { transitionDelay: `${delayMs}ms` } : {}),
    ...style,
  };

  return (
    <div
      ref={ref}
      className={`n-reveal ${visible ? 'is-in' : ''} ${staggerClass} ${className}`.trim()}
      style={mergedStyle}
    >
      {children}
    </div>
  );
}

export interface TiltGlareCardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  accentGradient?: string;
}

/**
 * Apple-style 3D Perspective Tilt + Specular Liquid Glare Card.
 */
export function TiltGlareCard({
  children,
  className = '',
  style,
  accentGradient = 'linear-gradient(135deg, rgba(224, 122, 79, 0.10), rgba(255, 255, 255, 0.02))',
  ...rest
}: TiltGlareCardProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: (0.5 - py) * 4,
      ry: (px - 0.5) * 4,
      gx: px * 100,
      gy: py * 100,
      active: true,
    });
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
        transform: `perspective(900px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
        transition: tilt.active
          ? 'transform 100ms ease-out, border-color 200ms ease'
          : 'transform 350ms cubic-bezier(0.32, 0.72, 0, 1), border-color 200ms ease',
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
          transition: 'opacity 240ms ease',
          background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(255,255,255,0.12), transparent 55%), ${accentGradient}`,
        }}
      />
      <div className="n-card-inner" style={{ position: 'relative', zIndex: 1 }}>
        {children}
      </div>
    </div>
  );
}
