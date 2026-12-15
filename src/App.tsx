import { useEffect } from 'react';
import { useApp } from './store/useApp';
import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard';
import RoomsPage from './components/RoomsPage';
import ScanPage from './components/ScanPage';
import EditorPage from './components/EditorPage';
import FurniturePage from './components/FurniturePage';
import SettingsPage from './components/SettingsPage';
import { Boxes, X } from 'lucide-react';

export default function App() {
  const { view, refreshProjects, error, notice, setError, setNotice, loading } = useApp();

  useEffect(() => { refreshProjects(); }, [refreshProjects]);

  return (
    <div className="h-full flex bg-[var(--bg)] text-[var(--text)]">
      <Sidebar />
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-14 border-b border-[var(--line)] bg-[var(--bg-2)] flex items-center justify-between px-5 shrink-0">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 text-[var(--accent)]">
              <Boxes size={20} />
              <span className="font-semibold tracking-wide text-sm text-[var(--text)]">ROOMIX <span className="text-[var(--accent)]">3D</span></span>
            </div>
            <span className="text-[var(--line-soft)]">|</span>
            <span className="text-sm text-[var(--muted)] capitalize">{view === 'rooms' ? 'My Rooms' : view === 'scan' ? 'Scan Room' : view === 'furniture' ? 'Furniture Library' : view}</span>
          </div>
          <div className="flex items-center gap-3 text-xs text-[var(--muted)]">
            {loading && <span className="text-[var(--accent)]">Loading...</span>}
            <span className="hidden md:inline">Professional Room Planner</span>
          </div>
        </header>

        {(error || notice) && (
          <div className={`px-5 py-2 text-sm flex items-center justify-between gap-4 border-b ${error ? 'bg-[#3a1f1d] border-[#5a3330] text-[#f2c6bf]' : 'bg-[#1f2a24] border-[#2f4a3a] text-[#cfe6d8]'}`}>
            <span>{error || notice}</span>
            <button className="btn-icon hover:bg-white/5 rounded" onClick={() => { setError(null); setNotice(null); }} aria-label="Dismiss"><X size={16} /></button>
          </div>
        )}

        <main className="flex-1 min-h-0 overflow-hidden">
          {view === 'dashboard' && <Dashboard />}
          {view === 'rooms' && <RoomsPage />}
          {view === 'scan' && <ScanPage />}
          {view === 'editor' && <EditorPage />}
          {view === 'furniture' && <FurniturePage />}
          {view === 'settings' && <SettingsPage />}
        </main>
      </div>
    </div>
  );
}
