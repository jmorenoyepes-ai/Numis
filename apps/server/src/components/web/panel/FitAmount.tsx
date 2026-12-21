import React from 'react';

interface FitAmountProps {
  text: string;
  /** Tamaño normal en px; con montos largos baja solo hasta caber en su tarjeta. */
  size: number;
  className?: string;
  style?: React.CSSProperties;
}

/**
 * Monto en una sola línea que se encoge para caber en el ancho de su contenedor
 * (`.fit-host`, consulta de contenedor). "$ 999.999.999.999" nunca se parte a la mitad.
 */
export function FitAmount({ text, size, className, style }: FitAmountProps) {
  return (
    <span
      className={`fit-amount tabular-nums ${className ?? ''}`}
      style={{
        ['--len' as string]: Math.max(text.length, 6),
        ['--fs' as string]: `${size}px`,
        ...style,
      }}
    >
      {text}
    </span>
  );
}
