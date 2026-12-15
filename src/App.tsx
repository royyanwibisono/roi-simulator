import React, { useEffect } from 'react';
import { Layout } from './components/layout/Layout';
import { useStore } from './store/useStore';
import { Dashboard } from './components/modules/Dashboard';
import { Discovery } from './components/modules/Discovery';
import { Solutions } from './components/modules/Solutions';
import { Costs } from './components/modules/Costs';
import { ROI } from './components/modules/ROI';
import { TOHO } from './components/modules/TOHO';
import { Sensitivity } from './components/modules/Sensitivity';
import { Recommendation } from './components/modules/Recomendation';
import { Learning } from './components/modules/Learning';
import { Presentation } from './components/modules/Presentation';
import { Assessment } from './components/modules/Assesment';

function App() {
  // ✅ RULE: Call useStore exactly ONCE at the top level of the component
  const store = useStore();
  const { currentModule } = store;

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        import('./utils/exportImport').then(m => m.exportJSON());
      }
      if ((e.ctrlKey || e.metaKey) && e.key === 'o') {
        e.preventDefault();
        import('./utils/exportImport').then(m => m.triggerImportDialog());
      }
      if ((e.ctrlKey || e.metaKey) && e.key === 'p') {
        e.preventDefault();
        window.print();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);

  const modules: Record<string, React.ReactNode> = {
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

  return (
    <Layout>
      {modules[currentModule] || <Dashboard />}
    </Layout>
  );
}

export default App;