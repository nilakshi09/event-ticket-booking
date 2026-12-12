import { useId, type InputHTMLAttributes } from 'react';
import { fieldClasses, helpClasses, labelClasses } from './fieldStyles';

interface TextFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  hint?: string;
  /** Hide the label visually (it stays available to screen readers). */
  hideLabel?: boolean;
  /** Mark as invalid without a message of its own (e.g. one of a min/max pair). */
  invalid?: boolean;
}

export function TextField({ label, error, hint, hideLabel = false, invalid = false, className = '', ...rest }: TextFieldProps) {
  const id = useId();
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;

  return (
    <div className={`flex min-w-0 flex-col gap-2 ${className}`}>
      <label htmlFor={id} className={hideLabel ? 'sr-only' : labelClasses}>
        {label}
      </label>
      <input
        id={id}
        {...rest}
        aria-invalid={error || invalid ? true : undefined}
        aria-describedby={describedBy}
        className={fieldClasses(Boolean(error) || invalid)}
      />
      {error ? (
        <p id={`${id}-error`} className={`${helpClasses} text-danger`}>
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${id}-hint`} className={`${helpClasses} text-ink-faint`}>
            {hint}
          </p>
        )
      )}
    </div>
  );
}
