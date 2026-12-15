import { useState } from 'react';
import type { ReactNode } from 'react';
import { useStore } from '../../store/useStore';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';

interface LayoutProps {
  children: ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const [navOpen, setNavOpen] = useState(false);
  const { stateIsSample, meta } = useStore();
  const presentation = meta.mode === 'presentation';

  return (
    <div id="app" className="min-h-screen">
      <Sidebar open={navOpen} onNavigate={() => setNavOpen(false)} />

      <div id="app-main" className="flex min-h-screen flex-col lg:ml-rail">
        <Topbar onOpenNav={() => setNavOpen(true)} />

        <main className="mx-auto w-full max-w-content flex-1 px-[26px] pb-16 pt-[22px] max-md:px-4">
          {stateIsSample && (
            <div className="banner banner-gold" data-print="hide">
              <span>
                <b>Skenario Demonstrasi.</b> Seluruh angka pada skenario ini adalah <b>Simulation Assumption</b>{' '}
                (asumsi simulasi yang dapat diedit) — bukan data pelanggan aktual. Gunakan tombol{' '}
                <b>Muat Skenario Contoh</b> / <b>Reset Data</b> di sidebar.
              </span>
            </div>
          )}

          {presentation && (
            <div className="banner banner-info" data-print="hide">
              <span>
                <b>Presentation Mode aktif.</b> Panel pembelajaran, catatan internal, dan klasifikasi data
                disembunyikan. Data internal (margin, procurement cost, CAC) dimask otomatis.
              </span>
            </div>
          )}

          {children}
        </main>
      </div>
    </div>
  );
}
