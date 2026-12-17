'use client';

import { formatCOP } from '@numis/shared';
import React from 'react';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  loading?: boolean;
}

export function Button({
  variant = 'primary',
  loading = false,
  disabled,
  className = '',
  children,
  type = 'button',
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`n-btn n-btn-${variant} ${className}`.trim()}
      {...rest}
    >
      {loading ? 'Guardando…' : children}
    </button>
  );
}

export interface IconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  'aria-label': string;
}

export function IconButton({
  variant = 'secondary',
  className = '',
  children,
  type = 'button',
  ...rest
}: IconButtonProps) {
  return (
    <button
      type={type}
      className={`n-btn n-btn-${variant} n-btn-icon ${className}`.trim()}
      {...rest}
    >
      {children}
    </button>
  );
}

export interface ChipProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  active?: boolean;
}

export function Chip({ active = false, className = '', type = 'button', ...rest }: ChipProps) {
  return (
    <button
      type={type}
      data-active={active ? 'true' : 'false'}
      className={`n-chip ${className}`.trim()}
      {...rest}
    />
  );
}

export interface TabProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  active?: boolean;
}

export function Tab({ active = false, className = '', type = 'button', ...rest }: TabProps) {
  return (
    <button
      type={type}
      data-active={active ? 'true' : 'false'}
      className={`n-tab ${className}`.trim()}
      {...rest}
    />
  );
}

export interface TextFieldProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
}

export const TextField = React.forwardRef<HTMLInputElement, TextFieldProps>(
  function TextField({ label, className = '', id, ...rest }, ref) {
    const generatedId = React.useId();
    const inputId = id ?? generatedId;
    return (
      <label htmlFor={inputId} style={{ display: 'grid', gap: 6 }}>
        {label ? (
          <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--ink-muted)' }}>{label}</span>
        ) : null}
        <input ref={ref} id={inputId} className={`n-field ${className}`.trim()} {...rest} />
      </label>
    );
  },
);

export interface ToggleProps {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
}

export function Toggle({ checked, onChange, label }: ToggleProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`n-btn ${checked ? 'n-btn-primary' : 'n-btn-secondary'}`}
      style={{ minWidth: 96 }}
    >
      {checked ? 'Activado' : 'Desactivado'}
    </button>
  );
}

export function KeypadButton({
  className = '',
  type = 'button',
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type={type} className={`n-key ${className}`.trim()} {...rest} />;
}

export function RangeSlider({
  className = '',
  ...rest
}: Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'>) {
  return <input type="range" className={className} {...rest} />;
}

export interface MoneyProps {
  amount: number;
  kind?: 'expense' | 'income' | 'neutral';
  hidden?: boolean;
  size?: 'sm' | 'md' | 'xl';
  className?: string;
}

export function Money({
  amount,
  kind = 'neutral',
  hidden = false,
  size = 'md',
  className = '',
}: MoneyProps) {
  const prefix = kind === 'expense' ? '−' : kind === 'income' ? '+' : '';
  const color = kind === 'income' ? 'var(--income)' : 'var(--ink)';
  const fontSize = size === 'xl' ? 36 : size === 'sm' ? 14 : 18;
  const displayClass = size === 'xl' ? 'n-display n-num' : 'n-num';

  return (
    <span className={`${displayClass} ${className}`.trim()} style={{ color, fontSize, fontWeight: 600 }}>
      {hidden ? '$ ••••••' : `${prefix}${formatCOP(Math.abs(amount))}`}
    </span>
  );
}
