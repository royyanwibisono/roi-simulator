import type { InputHTMLAttributes } from 'react';

interface InputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label?: string;
  help?: string;
  /** Pre-formatted read-out shown next to the raw value (e.g. "Rp 1.750.000"). */
  format?: string;
  type?: 'text' | 'number' | 'email' | 'password';
  /** Highlights the field as an assumption the user is expected to review. */
  flagged?: boolean;
}

export function Input({ label, help, format, type = 'text', flagged = false, className = '', ...props }: InputProps) {
  const isNumber = type === 'number';
  return (
    <label className="flex flex-col gap-1">
      {label && <span className="lbl mb-0">{label}</span>}
      <span className="flex items-center gap-2">
        <input
          type={type}
          className={[
            'inp',
            isNumber ? 'inp-num' : '',
            flagged ? 'inp-flag' : '',
            className
          ]
            .filter(Boolean)
            .join(' ')}
          {...props}
        />
        {format && <span className="text-2xs font-num text-ink-muted whitespace-nowrap">{format}</span>}
      </span>
      {help && <span className="text-2xs text-ink-muted">{help}</span>}
    </label>
  );
}
