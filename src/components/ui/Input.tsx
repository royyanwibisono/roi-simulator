import React from 'react';

interface InputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label?: string;
  help?: string;
  format?: string;
  type?: 'text' | 'number' | 'email' | 'password';
}

export function Input({ label, help, format, type = 'text', className = '', ...props }: InputProps) {
  return (
    <div className="flex flex-col gap-1">
      {label && <label className="text-xs font-semibold text-gray-600">{label}</label>}
      <div className="flex items-center gap-2">
        <input
          type={type}
          className={`w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue/25 focus:border-blue ${type === 'number' ? 'text-right max-w-[190px]' : ''} ${className}`}
          {...props}
        />
        {format && <span className="text-xs text-gray-500 bg-gray-50 px-2 py-1 rounded whitespace-nowrap">{format}</span>}
      </div>
      {help && <div className="text-xs text-gray-400">{help}</div>}
    </div>
  );
}