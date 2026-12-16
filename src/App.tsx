import { useEffect } from 'react';
import type { ReactNode } from 'react';
import { exportJSON, triggerImportDialog } from './utils/exportImport';
import { Layout } from './components/layout/Layout';
import { useStore } from './store/useStore';
import { useThemeDocument } from './store/useTheme';
import { Dashboard } from './components/modules/Dashboard';
import { Discovery } from './components/modules/Discovery';
import { Solutions } from './components/modules/Solutions';
import { Costs } from './components/modules/Costs';
import { ROI } from './components/modules/ROI';
import { TOHO } from './components/modules/TOHO';
import { Sensitivity } from './components/modules/Sensitivity';
import { Recommendation } from './components/modules/Recommendation';
import { Learning } from './components/modules/Learning';
import { Presentation } from './components/modules/Presentation';
import { Assessment } from './components/modules/Assessment';

const MODULES: Record<string, ReactNode> = {
  dashboard: <Dashboard />,
  discovery: <Discovery />,
  assessment: <Assessment />,
  solutions: <Solutions />,
  costs: <Costs />,
  roi: <ROI />,
  toho: <TOHO />,
  sensitivity: <Sensitivity />,
  recommendation: <Recommendation />,
  learning: <Learning />,
  presentation: <Presentation />
};

function useGlobalShortcuts() {
  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (!event.ctrlKey && !event.metaKey) return;
      const key = event.key.toLowerCase();
      if (key === 's') {
        event.preventDefault();
        exportJSON();
      } else if (key === 'o') {
        event.preventDefault();
        triggerImportDialog();
      } else if (key === 'p') {
        event.preventDefault();
        window.print();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);
}

function App() {
  const currentModule = useStore((s) => s.currentModule);
  useGlobalShortcuts();
  useThemeDocument();

  return <Layout>{MODULES[currentModule] ?? <Dashboard />}</Layout>;
}

export default App;
