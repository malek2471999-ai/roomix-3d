import { LayoutDashboard, FolderOpen, ScanLine, PencilRuler, Armchair, Settings } from 'lucide-react';
import { useApp } from '../store/useApp';
import type { ViewMode } from '../types';

const items: { id: ViewMode; label: string; icon: any }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'rooms', label: 'My Rooms', icon: FolderOpen },
  { id: 'scan', label: 'Scan Room', icon: ScanLine },
  { id: 'editor', label: '3D Editor', icon: PencilRuler },
  { id: 'furniture', label: 'Furniture Library', icon: Armchair },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export default function Sidebar() {
  const { view, setView, activeProjectId, getActive, saveActive } = useApp();
  const active = getActive();

  const go = async (id: ViewMode) => {
    if (id === 'editor') {
      if (activeProjectId) { setView('editor'); return; }
      // open most recent or prompt via dashboard
      setView('rooms');
      return;
    }
    setView(id);
  };

  return (
    <aside className="w-60 shrink-0 bg-[var(--bg-2)] border-r border-[var(--line)] flex flex-col">
      <div className="p-4 border-b border-[var(--line)]">
        <div className="text-xs text-[var(--muted)] uppercase tracking-[.18em] font-semibold">Workspace</div>
        {active ? (
          <div className="mt-3">
            <div className="text-sm font-medium truncate" title={active.name}>{active.name}</div>
            <div className="text-xs text-[var(--muted)] mt-1">{active.room.width.toFixed(1)}m × {active.room.length.toFixed(1)}m × {active.room.height.toFixed(1)}m</div>
            <button className="btn btn-sm mt-3 w-full justify-center" onClick={() => saveActive()}>Save Project</button>
          </div>
        ) : (
          <div className="mt-3 text-sm text-[var(--muted)]">No project open</div>
        )}
      </div>

      <nav className="p-2 flex-1">
        {items.map(item => {
          const Icon = item.icon;
          const activeNav = view === item.id;
          return (
            <button
              key={item.id}
              onClick={() => go(item.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm mb-1 transition-colors ${activeNav ? 'bg-[#2a2a24] text-[var(--accent)] border border-[#4a4332]' : 'text-[#cfd5da] hover:bg-[var(--panel-2)] border border-transparent'}`}
            >
              <Icon size={18} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-[var(--line)] text-[11px] text-[var(--muted)] leading-relaxed">
        <div className="font-semibold text-[#c8ced4] mb-1">Roomix 3D</div>
        Local-first room planner. Your projects are saved in this browser.
      </div>
    </aside>
  );
}
