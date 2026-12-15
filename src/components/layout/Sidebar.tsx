import { useEffect, useState } from 'react';
import { useStore } from '../../store/useStore';
import { Icon } from '../ui/Icon';
import { NAV_ITEMS } from './navigation';
import { exportDiscoveryCSV, exportJSON, triggerImportDialog } from '../../utils/exportImport';

const RESET_ARM_TIMEOUT_MS = 3000;

interface SidebarProps {
  open: boolean;
  onNavigate: () => void;
}

export function Sidebar({ open, onNavigate }: SidebarProps) {
  const { currentModule, setModule, meta, setMode, loadSample, resetAll, stateIsSample } = useStore();
  const [resetArmed, setResetArmed] = useState(false);

  useEffect(() => {
    if (!resetArmed) return;
    const timer = window.setTimeout(() => setResetArmed(false), RESET_ARM_TIMEOUT_MS);
    return () => window.clearTimeout(timer);
  }, [resetArmed]);

  const presentation = meta.mode === 'presentation';

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-40 bg-navy-950/50 lg:hidden"
          onClick={onNavigate}
          aria-hidden="true"
        />
      )}
      <aside
        id="app-sidebar"
        className={`fixed inset-y-0 left-0 z-50 flex w-rail flex-col bg-gradient-to-b from-navy-900 via-navy-800 to-navy-700 text-[#C7D2E6] transition-transform duration-200 lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
        aria-label="Navigasi modul"
      >
      <div className="flex items-center gap-3 border-b border-white/10 px-[18px] pb-3.5 pt-[18px]">
        <div className="grid h-[42px] w-[42px] shrink-0 place-items-center rounded-[10px] bg-gradient-to-br from-gold to-gold-600 text-[15px] font-extrabold tracking-wide text-navy-950">
          TG
        </div>
        <div className="min-w-0">
          <div className="text-base font-bold tracking-wide text-white">TOHO GPS</div>
          <div className="text-2xs leading-tight text-[#8FA0BC]">Business Solution &amp; ROI Simulator</div>
        </div>
      </div>

      <div className="mx-3.5 mt-3.5 flex gap-1.5 rounded-[10px] bg-white/[0.06] p-1">
        {(['learning', 'presentation'] as const).map((mode) => (
          <button
            key={mode}
            type="button"
            aria-pressed={meta.mode === mode}
            className={`flex-1 rounded-lg px-1 py-[7px] text-xs font-semibold transition-colors duration-150 ${
              meta.mode === mode
                ? mode === 'presentation'
                  ? 'bg-blue text-white'
                  : 'bg-gold text-navy-950'
                : 'text-[#A9B7CE] hover:text-white'
            }`}
            onClick={() => setMode(mode)}
          >
            {mode === 'presentation' ? 'Presentation Mode' : 'Learning Mode'}
          </button>
        ))}
      </div>

      <nav className="flex-1 overflow-y-auto px-2.5 py-2.5">
        {NAV_ITEMS.map((item, i) => (
          <button
            key={item.id}
            type="button"
            className={`nav-rail ${currentModule === item.id ? 'nav-rail-on' : ''}`}
            aria-current={currentModule === item.id ? 'page' : undefined}
            onClick={() => {
              setModule(item.id);
              onNavigate();
            }}
          >
            <Icon name={item.icon} className="h-[18px] w-[18px] shrink-0 opacity-90" />
            <span className="flex-1">{item.label}</span>
            <span className="rounded-full bg-white/[0.07] px-2 py-px font-num text-2xs text-[#7488A8]">
              {String(i + 1).padStart(2, '0')}
            </span>
          </button>
        ))}
      </nav>

      <div className="flex flex-col gap-1.5 border-t border-white/10 p-3.5">
        <button type="button" className="btn btn-gold btn-sm btn-block" onClick={loadSample}>
          Muat Skenario Contoh
        </button>
        <div className="mt-1 grid gap-1 border-t border-white/10 pt-2.5">
          <div className="flex items-center justify-between px-1 pb-0.5">
            <span className="text-2xs font-semibold uppercase tracking-[0.06em] text-[#7488A8]">Data skenario</span>
            {stateIsSample && <span className="chip chip-purple">Contoh</span>}
          </div>
          <button type="button" className="btn btn-quiet btn-sm btn-block justify-start" onClick={() => exportJSON()}>
            Ekspor Skenario (JSON)
          </button>
          <button type="button" className="btn btn-quiet btn-sm btn-block justify-start" onClick={() => exportDiscoveryCSV()}>
            Ekspor Discovery (CSV)
          </button>
          <button type="button" className="btn btn-quiet btn-sm btn-block justify-start" onClick={() => triggerImportDialog()}>
            Impor Skenario (JSON)
          </button>
          <button type="button" className="btn btn-quiet btn-sm btn-block justify-start" onClick={() => window.print()}>
            Print / Export PDF
          </button>
          <button
            type="button"
            className={`btn btn-sm btn-block justify-start ${
              resetArmed
                ? 'border-neg/60 bg-neg/20 text-white hover:bg-neg/30'
                : 'border-white/10 bg-white/5 text-[#F0B4B2] hover:bg-white/10 hover:text-white'
            }`}
            onClick={() => {
              if (resetArmed) {
                resetAll();
                setResetArmed(false);
              } else {
                setResetArmed(true);
              }
            }}
          >
            {resetArmed ? 'Klik lagi untuk konfirmasi reset' : 'Reset Data'}
          </button>
        </div>
        <p className="mt-1 text-center text-[10.5px] leading-snug text-[#7488A8]">
          v1.1 · {presentation ? 'mode presentasi aktif' : 'data tersimpan otomatis di browser ini'}
        </p>
        </div>
      </aside>
    </>
  );
}
