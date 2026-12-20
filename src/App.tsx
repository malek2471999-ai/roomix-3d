import { useEffect, useState } from 'react';
import { useApp } from './store/useApp';
import Dashboard from './components/Dashboard';
import RoomsPage from './components/RoomsPage';
import ScanPage from './components/ScanPage';
import EditorPage from './components/EditorPage';
import FurniturePage from './components/FurniturePage';
import SettingsPage from './components/SettingsPage';
import DesktopShell from './components/DesktopShell';
import { usePwa } from './pwa';
import { Boxes, Home, FolderOpen, ScanLine, PencilRuler, Armchair, X, CheckCircle2, AlertCircle, Sparkles, ArrowRight, Download, RefreshCw } from 'lucide-react';
import type { ViewMode } from './types';

const navItems: { id: ViewMode; label: string; icon: any }[] = [
  { id: 'dashboard', label: 'Home', icon: Home },
  { id: 'rooms', label: 'Projects', icon: FolderOpen },
  { id: 'scan', label: 'Scan', icon: ScanLine },
  { id: 'editor', label: 'Editor', icon: PencilRuler },
  { id: 'furniture', label: 'Furniture', icon: Armchair },
];

const onboardingSteps = [
  { icon: Boxes, title: 'Design in real 3D', body: 'Create a room, set dimensions, and place real 3D furniture.' },
  { icon: ScanLine, title: 'Scan or build manually', body: 'Capture photos for analysis/import, or set up your room manually in seconds.' },
  { icon: Sparkles, title: 'Refine and export', body: 'Change materials, lighting, and styles. Export PNG, GLB, JSON, or a report.' },
];

function useDesktopMode(standalone: boolean) {
  const [isDesktop, setIsDesktop] = useState(() => standalone || window.innerWidth >= 980);

  useEffect(() => {
    const update = () => setIsDesktop(standalone || window.innerWidth >= 980);
    window.addEventListener('resize', update);
    update();
    return () => window.removeEventListener('resize', update);
  }, [standalone]);

  return isDesktop;
}

export default function App() {
  const { view, refreshProjects, error, notice, setError, setNotice, loading, getActive, activeProjectId, setView, saveActive, restoreLastProject, onboarded, setOnboarded } = useApp();
  const [confirm, setConfirm] = useState<{message:string; onYes:()=>void} | null>(null);
  const [showOnboard, setShowOnboard] = useState(!onboarded);
  const [onboardStep, setOnboardStep] = useState(0);
  const pwa = usePwa();
  const isDesktop = useDesktopMode(pwa.standalone);

  useEffect(() => { refreshProjects().then(()=>restoreLastProject()); }, [refreshProjects, restoreLastProject]);
  useEffect(() => { if (!onboarded) setShowOnboard(true); }, [onboarded]);
  useEffect(() => { if (notice) { const t = setTimeout(()=>setNotice(null), 2600); return ()=>clearTimeout(t);} }, [notice, setNotice]);
  useEffect(() => {
    const handler = (e: any) => setConfirm(e.detail);
    window.addEventListener('roomix-confirm', handler as any);
    return () => window.removeEventListener('roomix-confirm', handler as any);
  }, []);

  const active = getActive();
  const go = (id: ViewMode) => {
    if (id === 'editor' && !activeProjectId) { setView('rooms'); return; }
    setView(id);
  };

  const finishOnboard = () => { setOnboarded(); setShowOnboard(false); };

  const pages = (
    <>
      {loading && <div className="px-4 py-2 text-xs text-[var(--muted)] border-b border-[var(--line)] bg-[var(--bg-2)]">Loading.</div>}
      <div className="flex-1 min-h-0 overflow-hidden">
        {view === 'dashboard' && <Dashboard />}
        {view === 'rooms' && <RoomsPage />}
        {view === 'scan' && <ScanPage />}
        {view === 'editor' && <EditorPage />}
        {view === 'furniture' && <FurniturePage />}
        {view === 'settings' && <SettingsPage />}
      </div>
    </>
  );

  const mobileShell = (
    <div className="app-shell">
      <header className="mobile-topbar">
        <button className="flex items-center gap-2.5 min-w-0" onClick={() => setView('dashboard')} aria-label="Go home">
          <div className="w-9 h-9 rounded-xl bg-[#efe6d8] text-[var(--accent)] flex items-center justify-center shrink-0"><Boxes size={18} /></div>
          <div className="min-w-0 text-left">
            <div className="font-semibold tracking-[0.08em] text-[13px] leading-none text-[var(--text)]">ROOMIX <span className="text-[var(--accent)]">3D</span></div>
            <div className="text-[10px] text-[var(--muted)] mt-1 truncate">{active ? active.name : 'Premium room planner'}</div>
          </div>
        </button>
        <div className="flex items-center gap-2">
          {active && <button className="btn btn-sm hidden sm:inline-flex" onClick={() => saveActive()}>Save</button>}
          <button className={`btn btn-ghost btn-icon ${view==='settings'?'text-[var(--accent)]':'text-[var(--muted)]'}`} onClick={() => setView('settings')} aria-label="Settings">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1 1 0 0 0 .2 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1 1 0 0 0-1.8.2 1 1 0 0 0-.2.6V21a2 2 0 0 1-4 0v-.1a1 1 0 0 0-1.8-.2 1 1 0 0 0-1.8-.2l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1 1 0 0 0-.2-1.8 1 1 0 0 0-.6-.2H3a2 2 0 0 1 0-4h.1a1 1 0 0 0 .2-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1 1 0 0 0 1.8-.2 1 1 0 0 0 .2-.6V3a2 2 0 0 1 4 0v.1a1 1 0 0 0 1.8.2 1 1 0 0 0 1.8.2l.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1 1 0 0 0 .2 1.8 1 1 0 0 0 .6.2H21a2 2 0 0 1 0 4h-.1a1 1 0 0 0-.2.6z"/></svg>
          </button>
        </div>
      </header>

      <div className="app-body">
        <aside className="desktop-sidebar w-[260px] shrink-0 bg-[var(--bg-2)] border-r border-[var(--line)] flex-col">
          <div className="p-5 border-b border-[var(--line)]">
            <div className="label">Workspace</div>
            {active ? (
              <div>
                <div className="font-semibold truncate">{active.name}</div>
                <div className="text-xs text-[var(--muted)] mt-1">{active.room.width.toFixed(1)}m x {active.room.length.toFixed(1)}m x {active.room.height.toFixed(1)}m</div>
                <button className="btn btn-sm w-full mt-4" onClick={() => saveActive()}>Save project</button>
              </div>
            ) : <div className="text-sm text-[var(--muted)]">No project open</div>}
          </div>
          <nav className="p-3 flex-1">
            {navItems.map(item => {
              const Icon = item.icon;
              const activeNav = view === item.id;
              return <button key={item.id} onClick={() => go(item.id)} className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm mb-1.5 transition-colors ${activeNav?'bg-[#f1e9dd] text-[var(--accent)] font-semibold':'text-[#5f666d] hover:bg-[#f3efea]'}`}><Icon size={18}/><span>{item.label}</span></button>;
            })}
            <button onClick={() => setView('settings')} className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm mb-1.5 transition-colors ${view==='settings'?'bg-[#f1e9dd] text-[var(--accent)] font-semibold':'text-[#5f666d] hover:bg-[#f3efea]'}`}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1 1 0 0 0 .2 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1 1 0 0 0-1.8.2 1 1 0 0 0-.2.6V21a2 2 0 0 1-4 0v-.1a1 1 0 0 0-1.8-.2 1 1 0 0 0-1.8-.2l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1 1 0 0 0-.2-1.8 1 1 0 0 0-.6-.2H3a2 2 0 0 1 0-4h.1a1 1 0 0 0 .2-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1 1 0 0 0 1.8-.2 1 1 0 0 0 .2-.6V3a2 2 0 0 1 4 0v.1a1 1 0 0 0 1.8.2 1 1 0 0 0 1.8.2l.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1 1 0 0 0 .2 1.8 1 1 0 0 0 .6.2H21a2 2 0 0 1 0 4h-.1a1 1 0 0 0-.2.6z"/></svg><span>Settings</span>
            </button>
          </nav>
          <div className="p-5 border-t border-[var(--line)] text-[11px] text-[var(--muted)] leading-relaxed"><div className="font-semibold text-[var(--text)] mb-1">Local-first</div>Projects and media are saved on this device.</div>
        </aside>

        <main className="app-main">{pages}</main>
      </div>

      <nav className="mobile-nav" aria-label="Main navigation">
        {navItems.map(item => {
          const Icon = item.icon;
          const activeNav = view === item.id;
          return <button key={item.id} onClick={() => go(item.id)} className={`mobile-nav-item ${activeNav?'active':''}`}><Icon/><span>{item.label}</span></button>;
        })}
      </nav>
    </div>
  );

  return (
    <>
      {isDesktop ? <DesktopShell>{pages}</DesktopShell> : mobileShell}

      <div className="pwa-actions">
        {pwa.canInstall && !pwa.standalone && (
          <button className="btn btn-sm btn-primary pwa-action" onClick={() => pwa.install()}>
            <Download size={14} /> Install app
          </button>
        )}
        {pwa.updateAvailable && (
          <button className="btn btn-sm pwa-action" onClick={pwa.applyUpdate} disabled={pwa.updating}>
            <RefreshCw size={14} className={pwa.updating ? 'animate-spin' : ''} /> {pwa.updating ? 'Updating' : 'Update available'}
          </button>
        )}
      </div>

      <div className="toast-wrap">
        {error && <div className="toast error"><AlertCircle size={18} className="shrink-0 mt-0.5"/><div className="flex-1 text-sm">{error}</div><button onClick={()=>setError(null)} className="p-1 text-[#a44d43]"><X size={16}/></button></div>}
        {notice && <div className="toast success"><CheckCircle2 size={18} className="shrink-0 mt-0.5"/><div className="flex-1 text-sm">{notice}</div><button onClick={()=>setNotice(null)} className="p-1 text-[#496657]"><X size={16}/></button></div>}
      </div>

      {confirm && (
        <div className="modal-overlay" onClick={(e)=>{ if(e.target===e.currentTarget) setConfirm(null); }}>
          <div className="modal">
            <div className="text-lg font-semibold mb-2">Please confirm</div>
            <p className="text-sm text-[var(--muted)] leading-relaxed mb-6">{confirm.message}</p>
            <div className="flex gap-3 justify-end"><button className="btn" onClick={()=>setConfirm(null)}>Cancel</button><button className="btn btn-danger" onClick={()=>{ confirm.onYes(); setConfirm(null); }}>Delete</button></div>
          </div>
        </div>
      )}

      {showOnboard && (
        <div className="modal-overlay">
          <div className="modal w-full max-w-md">
            <div className="flex items-center justify-between mb-5">
              <div className="inline-flex items-center gap-2 text-[11px] font-semibold tracking-[0.12em] text-[var(--accent)]"><Sparkles size={13}/> WELCOME TO ROOMIX 3D</div>
              <button className="text-[var(--muted)] p-1" onClick={finishOnboard}><X size={18}/></button>
            </div>
            {(() => {
              const step = onboardingSteps[onboardStep];
              const Icon = step.icon;
              return <div className="min-h-[190px]">
                <div className="w-14 h-14 rounded-2xl bg-[#f1e9dd] text-[var(--accent)] flex items-center justify-center mb-5"><Icon size={26}/></div>
                <div className="text-xl font-semibold mb-2">{step.title}</div>
                <p className="text-sm text-[var(--muted)] leading-relaxed">{step.body}</p>
              </div>;
            })()}
            <div className="flex items-center justify-between mt-4">
              <div className="flex gap-1.5">{onboardingSteps.map((_,i)=><span key={i} className={`h-1.5 rounded-full transition-all ${i===onboardStep?'w-6 bg-[var(--accent)]':'w-1.5 bg-[#ddd6cc]'}`} />)}</div>
              <div className="flex gap-2">
                {onboardStep > 0 && <button className="btn btn-sm" onClick={()=>setOnboardStep(s=>s-1)}>Back</button>}
                {onboardStep < onboardingSteps.length-1
                  ? <button className="btn btn-sm btn-primary" onClick={()=>setOnboardStep(s=>s+1)}>Next <ArrowRight size={14}/></button>
                  : <button className="btn btn-sm btn-primary" onClick={finishOnboard}>Start designing <ArrowRight size={14}/></button>}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function askConfirm(message: string, onYes: () => void) {
  window.dispatchEvent(new CustomEvent('roomix-confirm', { detail: { message, onYes } }));
}
