import type { ReactNode } from 'react';

interface CardProps {
  title?: string;
  hint?: string;
  actions?: ReactNode;
  bodyClassName?: string;
  className?: string;
  children: ReactNode;
}

export function Card({ title, hint, actions, bodyClassName = '', className = '', children }: CardProps) {
  return (
    <section className={`card ${className}`}>
      {(title || actions) && (
        <header className="card-h">
          {title && <h3>{title}</h3>}
          {hint && <span className="text-2xs text-ink-muted">{hint}</span>}
          {actions && <div className="ml-auto flex items-center gap-2">{actions}</div>}
        </header>
      )}
      <div className={`card-b ${bodyClassName}`}>{children}</div>
    </section>
  );
}
