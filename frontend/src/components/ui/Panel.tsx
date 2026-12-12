import type { HTMLAttributes } from 'react';

/** The standard raised surface: one radius, one border, one shadow, generous padding. */
export function Panel({ className = '', children, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div {...rest} className={`rounded-2xl border border-line/70 bg-surface p-5 shadow-card sm:p-6 lg:p-7 ${className}`}>
      {children}
    </div>
  );
}
