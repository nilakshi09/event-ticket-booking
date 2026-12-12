/** Shared look for text inputs and selects, so every form control matches. */
export function fieldClasses(hasError: boolean): string {
  return [
    'h-11 w-full rounded-xl border bg-canvas/70 px-3.5 text-ink [color-scheme:dark]',
    'placeholder:text-ink-faint transition duration-150 ease-out',
    'focus:outline-none focus:ring-4',
    hasError
      ? 'border-danger focus:ring-danger/20'
      : 'border-line hover:border-line-strong focus:border-accent-from focus:ring-accent-from/20',
  ].join(' ');
}

export const labelClasses = 'text-sm font-bold text-ink';
export const helpClasses = 'text-sm leading-snug';
