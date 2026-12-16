import { useCallback, useMemo, useState } from 'react';
import { useStore } from '../../store/useStore';
import { calcConfidence } from '../../utils/calculations';
import { DISCOVERY_FIELDS } from '../../utils/constants';
import { GlossaryQuickView } from '../ui/GlossaryQuickView';
import { ThemeToggle } from '../ui/ThemeToggle';
import { navItem } from './navigation';
import { Icon } from '../ui/Icon';

interface TopbarProps {
  onOpenNav: () => void;
}

export function Topbar({ onOpenNav }: TopbarProps) {
  const state = useStore();
  const item = navItem(state.currentModule);
  const confidence = useMemo(() => calcConfidence(state), [state]);
  const presentation = state.meta.mode === 'presentation';
  const [glossaryOpen, setGlossaryOpen] = useState(false);
  const closeGlossary = useCallback(() => setGlossaryOpen(false), []);

  /* Completeness counts only concrete inputs, ignoring dropdowns that always have a value. */
  const { filled, total } = useMemo(() => {
    const fields = DISCOVERY_FIELDS.flatMap((sec) => sec.fields).filter((f) => f.t !== 'select');
    const discovery = state.discovery as unknown as Record<string, unknown>;
    const done = fields.filter((f) => String(discovery[f.k] ?? '').trim() !== '').length;
    return { filled: done, total: fields.length };
  }, [state.discovery]);
  const completenessPct = total ? Math.round((filled / total) * 100) : 0;

  return (
    <header
      id="app-topbar"
      className="sticky top-0 z-30 flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line bg-surface/95 px-[26px] py-3 backdrop-blur"
    >
      <button
        type="button"
        className="btn btn-ghost btn-sm lg:hidden"
        onClick={onOpenNav}
        aria-label="Buka menu modul"
      >
        ☰
      </button>

      <div className="min-w-0 flex-1">
        <h1 className="truncate text-[19px] font-bold">{item.label}</h1>
        <div className="truncate text-2xs text-ink-muted">{item.sub}</div>
      </div>

      <div id="app-topbar-actions" className="flex flex-wrap items-center justify-end gap-2">
        <ThemeToggle />

        <span
          className="hidden items-center gap-1.5 text-2xs text-ink-muted xl:flex"
          title="Kelengkapan isian Client Discovery"
        >
          <span className="progress w-[84px]">
            <i style={{ width: `${completenessPct}%` }} />
          </span>
          <b className="font-num">{completenessPct}%</b>
          <span className="text-ink-muted/80">
            ({filled}/{total})
          </span>
        </span>

        <span
          className={`chip ${confidence.cls === 'conf-hi' ? 'chip-green' : confidence.cls === 'conf-md' ? 'chip-amber' : 'chip-red'}`}
          title={`Data Confidence Score — ${confidence.filled} dari ${confidence.total} field discovery terisi, dibobot kualitas klasifikasi & confidence manfaat.`}
        >
          Data: {confidence.label} · {confidence.score}%
        </span>

        <span className={`chip ${presentation ? 'chip-blue' : 'chip-gold'}`}>
          {presentation ? 'Presentation Mode' : 'Learning Mode'}
        </span>

        {state.stateIsSample && <span className="chip chip-purple">Skenario Contoh</span>}

        {!presentation && (
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setGlossaryOpen(true)} title="Buka Glosarium cepat">
            <Icon name="book" className="mr-1.5 text-[15px] size-5" />
          </button>
        )}

        <button type="button" className="btn btn-ghost btn-sm" onClick={() => window.print()}
          title="Cetak halaman ini"
        >
          <Icon name="print" className="mr-1.5 text-[15px] size-5" />
        </button>
      </div>

      {!presentation && <GlossaryQuickView open={glossaryOpen} onClose={closeGlossary} />}
    </header>
  );
}
