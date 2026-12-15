import type { SelectHTMLAttributes } from 'react';

type Option = string | { value: string; label: string };

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  help?: string;
  options: readonly Option[];
}

function normalize(options: readonly Option[]) {
  return options.map((o) => (typeof o === 'string' ? { value: o, label: o } : o));
}

export function Select({ label, help, options, className = '', ...props }: SelectProps) {
  return (
    <label className="flex flex-col gap-1">
      {label && <span className="lbl mb-0">{label}</span>}
      <select className={`inp cursor-pointer ${className}`} {...props}>
        {normalize(options).map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      {help && <span className="text-2xs text-ink-muted">{help}</span>}
    </label>
  );
}
