import React from 'react';
import { Layout } from './components/layout/Layout';
import { useStore } from './store/useStore';
import { Dashboard } from './components/modules/Dashboard';
import { Discovery } from './components/modules/Discovery';
import { Assessment } from './components/modules/Assesment';
import { Solutions } from './components/modules/Solutions';
import { Costs } from './components/modules/Costs';
import { ROI } from './components/modules/ROI';
import { TOHO } from './components/modules/TOHO';
import { Sensitivity } from './components/modules/Sensitivity';
import { Recommendation } from './components/modules/Recomendation';
import { Learning } from './components/modules/Learning';
import { Presentation } from './components/modules/Presentation';


function App() {
  const { currentModule } = useStore();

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