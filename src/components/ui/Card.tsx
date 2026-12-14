import React from 'react';

interface CardProps {
  title?: string;
  hint?: string;
  children: React.ReactNode;
  className?: string;
}

export function Card({ title, hint, children, className = '' }: CardProps) {
  return (
    <div className={`card mb-4 ${className}`}>
      {title && (
        <div className="flex items-center gap-2 px-4 py-3 border-b border-gray-100">
          <h3 className="text-base font-bold text-navy-900">{title}</h3>
          {hint && <span className="text-xs text-gray-500">{hint}</span>}
        </div>
      )}
      <div className="p-4">{children}</div>
    </div>
  );
}