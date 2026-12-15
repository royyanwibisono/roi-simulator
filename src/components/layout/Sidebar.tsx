import React from 'react';
import { useStore } from '../../store/useStore';
import { Button } from '../ui/Button';
import { exportJSON, exportDiscoveryCSV, triggerImportDialog } from '../../utils/exportImport';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Overview Dashboard' },
  { id: 'discovery', label: 'Client Discovery' },
  { id: 'assessment', label: 'Problem Assessment' },
  { id: 'solutions', label: 'Solution Mapping' },
  { id: 'costs', label: 'Cost Estimation' },
  { id: 'roi', label: 'Client ROI Simulator' },
  { id: 'toho', label: 'TOHO Business Model' },
  { id: 'sensitivity', label: 'Sensitivity Analysis' },
  { id: 'recommendation', label: 'Business Recommendation' },
  { id: 'learning', label: 'Learning Center' },
  { id: 'presentation', label: 'Presentation Center' }
];

export function Sidebar() {
  const { currentModule, setModule, meta, setMode, loadSample, resetAll } = useStore();

  return (
    <aside className="fixed top-0 left-0 bottom-0 w-64 bg-gradient-to-b from-navy-900 via-navy-800 to-navy-700 text-gray-300 flex flex-col z-50">
      <div className="flex items-center gap-3 px-4 py-4 border-b border-white/10">
        <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-gold to-gold-600 text-navy-950 font-bold flex items-center justify-center">
          TG
        </div>
        <div>
          <div className="text-white font-bold">TOHO GPS</div>
          <div className="text-xs text-gray-400">Business Solution & ROI Simulator</div>
        </div>
      </div>

      <div className="flex gap-1 mx-3 my-3 bg-white/5 p-1 rounded-lg">
        <button
          className={`flex-1 text-xs font-semibold py-2 rounded-lg ${meta.mode === 'learning' ? 'bg-gold text-navy-950' : 'text-gray-400'}`}
          onClick={() => setMode('learning')}
        >
          Learning Mode
        </button>
        <button
          className={`flex-1 text-xs font-semibold py-2 rounded-lg ${meta.mode === 'presentation' ? 'bg-blue text-white' : 'text-gray-400'}`}
          onClick={() => setMode('presentation')}
        >
          Presentation Mode
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-2 py-2">
        {NAV_ITEMS.map((item, idx) => (
          <button
            key={item.id}
            className={`w-full flex items-center gap-3 px-3 py-2 text-sm rounded-lg mb-1 ${
              currentModule === item.id
                ? 'bg-blue/30 text-white border-l-3 border-gold'
                : 'hover:bg-white/5 hover:text-white'
            }`}
            onClick={() => setModule(item.id)}
          >
            <span className="flex-1 text-left">{item.label}</span>
            <span className="text-xs text-gray-500 bg-white/5 rounded-full px-2">
              {String(idx + 1).padStart(2, '0')}
            </span>
          </button>
        ))}
      </nav>

      <div className="p-3 border-t border-white/10 space-y-2">
        <Button variant="gold" size="sm" className="w-full" onClick={loadSample}>
          📋 Muat Skenario Contoh
        </Button>
        
        <div className="border-t border-white/10 pt-2 mt-2">
          <div className="text-xs text-gray-400 mb-1 px-1">💾 Data Management</div>
          <Button 
            variant="ghost" 
            size="sm" 
            className="w-full justify-start" 
            onClick={() => exportJSON()}
          >
            📤 Ekspor JSON (Full)
          </Button>
          <Button 
            variant="ghost" 
            size="sm" 
            className="w-full justify-start" 
            onClick={() => exportDiscoveryCSV()}
          >
            📊 Ekspor CSV (Discovery)
          </Button>
          <Button 
            variant="ghost" 
            size="sm" 
            className="w-full justify-start" 
            onClick={() => triggerImportDialog()}
          >
            📥 Impor Skenario
          </Button>
          <Button 
            variant="ghost" 
            size="sm" 
            className="w-full justify-start" 
            onClick={() => window.print()}
          >
            🖨️ Print / PDF
          </Button>
        </div>
        
        <div className="border-t border-white/10 pt-2 mt-2">
          <Button 
            variant="ghost" 
            size="sm" 
            className="w-full justify-start text-red-400 hover:text-red-300" 
            onClick={() => {
              if (confirm('⚠️ Semua data akan dihapus. Lanjutkan?')) {
                resetAll();
              }
            }}
          >
            🗑️ Reset Data
          </Button>
        </div>
        
        <div className="text-[10px] text-gray-500 text-center mt-2">
          v1.1 · Auto-save aktif
        </div>
      </div>
    </aside>
  );
}