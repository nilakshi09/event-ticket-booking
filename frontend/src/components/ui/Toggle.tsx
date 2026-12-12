import { useId } from 'react';

interface ToggleProps {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

/** An on/off switch; a real checkbox underneath, so it works with keyboard and screen readers. */
export function Toggle({ label, checked, onChange }: ToggleProps) {
  const id = useId();
  return (
    <label htmlFor={id} className="inline-flex cursor-pointer items-center gap-3 text-sm font-bold select-none">
      <input id={id} type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
      <span
        aria-hidden
        className="relative h-6 w-11 shrink-0 rounded-full border border-line-strong bg-raised transition peer-checked:border-transparent peer-checked:bg-accent peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent-from after:absolute after:top-0.5 after:left-0.5 after:size-[18px] after:rounded-full after:bg-ink after:transition-transform peer-checked:after:translate-x-5"
      />
      {label}
    </label>
  );
}
