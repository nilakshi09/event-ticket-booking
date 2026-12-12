import type { ButtonHTMLAttributes } from 'react';

type Variant = 'primary' | 'secondary' | 'danger' | 'ghost';
type Size = 'md' | 'sm';

const VARIANTS: Record<Variant, string> = {
  // The accent gradient is reserved for the main action on screen
  primary:
    'bg-accent text-white shadow-glow hover:-translate-y-px hover:brightness-110 active:translate-y-0',
  secondary:
    'bg-raised text-ink border border-line-strong hover:border-ink-faint hover:bg-[#33343d]',
  danger: 'bg-transparent text-danger border border-danger/50 hover:bg-danger/10 hover:border-danger',
  ghost: 'bg-transparent text-ink-muted hover:text-ink hover:bg-raised',
};

const SIZES: Record<Size, string> = {
  md: 'h-11 px-5 text-sm',
  sm: 'h-9 px-4 text-sm',
};

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  busy?: boolean;
}

export function Button({
  variant = 'primary',
  size = 'md',
  busy = false,
  className = '',
  children,
  disabled,
  type = 'button',
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      {...rest}
      disabled={disabled || busy}
      aria-busy={busy || undefined}
      className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-full font-bold whitespace-nowrap transition duration-150 ease-out disabled:pointer-events-none disabled:opacity-50 disabled:shadow-none ${SIZES[size]} ${VARIANTS[variant]} ${className}`}
    >
      {busy && (
        <span className="size-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden />
      )}
      {children}
    </button>
  );
}
