import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { ReactPortal } from 'react';
import { GLOSSARY } from '../../utils/constants';
import { Icon } from './Icon';

interface GlossaryQuickViewProps {
  open: boolean;
  onClose: () => void;
}

interface GlossaryGroup {
  letter: string;
  entries: Array<[string, string]>;
}

function groupByInitial(entries: Array<[string, string]>): GlossaryGroup[] {
  const groups: GlossaryGroup[] = [];
  for (const entry of entries) {
    const letter = entry[0].charAt(0).toUpperCase();
    const last = groups[groups.length - 1];
    if (last && last.letter === letter) last.entries.push(entry);
    else groups.push({ letter, entries: [entry] });
  }
  return groups;
}

function matchesQuery(term: string, definition: string, query: string): boolean {
  return term.toLowerCase().includes(query) || definition.toLowerCase().includes(query);
}

export function GlossaryQuickView({ open, onClose }: GlossaryQuickViewProps): ReactPortal | null {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const trimmedQuery = query.trim().toLowerCase();
  const groups = useMemo(() => {
    const filtered = trimmedQuery
      ? GLOSSARY.filter(([term, definition]) => matchesQuery(term, definition, trimmedQuery))
      : GLOSSARY;
    const sorted = [...filtered].sort(([a], [b]) => a.localeCompare(b));
    return groupByInitial(sorted);
  }, [trimmedQuery]);

  const matchCount = groups.reduce((sum, group) => sum + group.entries.length, 0);

  /* Focus the search on open, close on Escape, and lock page scroll behind the drawer. */
  useEffect(() => {
    if (!open) return undefined;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    inputRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent): void {
      if (event.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus();
    };
  }, [open, onClose]);

  if (!open) return null;

  /* Portaled to <body>: the sticky, blurred Topbar would otherwise trap a fixed overlay. */
  return createPortal(
    <div className="fixed inset-0 z-50 flex justify-end" role="presentation" data-print="hide">
      <div
        className="absolute inset-0 animate-[fade-in_160ms_ease-out] bg-navy-950/45 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />

      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="glossary-title"
        className="relative flex h-full w-full max-w-[460px] animate-[drawer-in_180ms_ease-out] flex-col border-l border-line bg-white shadow-pop"
      >
        <header className="flex items-start justify-between gap-3 bg-navy-900 px-5 py-4">
          <div>
            <h2 id="glossary-title" className="text-[18px] font-bold text-white">
              Glosarium
            </h2>
            <p className="text-2xs text-white/60">
              {GLOSSARY.length} istilah finansial &amp; teknis yang dipakai lintas modul
            </p>
          </div>
          <button type="button" className="btn btn-quiet btn-sm" onClick={onClose} aria-label="Tutup glosarium">
            <Icon name="x" className="text-[15px] size-5" />
          </button>
        </header>

        <div className="border-b border-line-soft bg-paper px-5 py-3">
          <label htmlFor="glossary-search" className="sr-only">
            Cari istilah
          </label>
          <div className="flex items-center gap-2">
            <input
              id="glossary-search"
              ref={inputRef}
              type="text"
              className="inp flex-1"
              placeholder="Cari istilah atau definisi…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            {query !== '' && (
              <button
                type="button"
                className="btn btn-ghost btn-sm shrink-0"
                onClick={() => {
                  setQuery('');
                  inputRef.current?.focus();
                }}
              >
                Clear
              </button>
            )}
          </div>
          {trimmedQuery !== '' && (
            <p className="mt-1.5 text-2xs text-ink-muted">
              {matchCount} dari {GLOSSARY.length} istilah cocok
            </p>
          )}
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          {groups.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-[13px] text-ink-soft">
                Tidak ada istilah yang cocok dengan “{query.trim()}”. Gunakan <b>Hapus filter</b> untuk melihat semua
                istilah.
              </p>
            </div>
          ) : (
            groups.map((group) => (
              <section key={group.letter} className="mb-4 last:mb-0">
                <div className="mb-1.5 text-2xs font-bold text-gold-600">{group.letter}</div>
                <dl className="grid gap-2.5">
                  {group.entries.map(([term, definition]) => (
                    <div key={term} className="border-l-2 border-gold/60 pl-3">
                      <dt className="text-[13px] font-bold text-navy-900">{term}</dt>
                      <dd className="text-2xs text-ink-soft">{definition}</dd>
                    </div>
                  ))}
                </dl>
              </section>
            ))
          )}
        </div>
      </aside>
    </div>,
    document.body
  );
}
