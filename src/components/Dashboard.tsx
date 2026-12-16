import { Plus, FolderOpen, ScanLine, ImagePlus, PenTool, Clock, ArrowRight, Sparkles, Armchair } from 'lucide-react';
import { useApp } from '../store/useApp';
import { AIProviderFactory } from '../ai/aiProvider';
import { formatMeters } from '../utils';
import { askConfirm } from '../App';

export default function Dashboard() {
  const { projects, newProject, openProject, setView, duplicateProject, removeProject, setNotice, getActive } = useApp();
  const recent = projects.slice(0, 6);
  const active = getActive();

  const handleNew = async () => { await newProject('My Room'); setNotice('New room created.'); };
  const handleManual = async () => { await newProject('Manual Room'); setNotice('Room ready. Set dimensions in the editor.'); };
  const suggestDesign = async () => {
    if (!active) {
      setNotice('No project open. Create or open a room first.');
      return;
    }
    const result = await AIProviderFactory.generateDesignSuggestion('browser-vision', active, active.style);
    if (result) {
      setNotice(` ${result.style} design suggestion generated. ${result.furnitureAdjustments.length} furniture adjustments recommended.`);
    } else {
      setNotice('AI design suggestion unavailable. Please ensure AI provider is enabled.');
    }
  };

  return (
    <div className="h-full surface-scroll safe-bottom-pad">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        <div className="panel p-6 sm:p-8 mb-6 overflow-hidden relative" style={{background:'linear-gradient(135deg,#fbf8f4 0%,#f1ebe2 100%)'}}>
          <div className="absolute -right-10 -top-10 w-44 h-44 rounded-full bg-[#e8dccb] opacity-40 blur-2xl pointer-events-none" />
          <div className="relative">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/70 border border-[var(--line)] text-[11px] font-semibold tracking-[0.12em] text-[var(--accent)] mb-4">
              <Sparkles size={13} /> PREMIUM 3D ROOM PLANNER
            </div>
            <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-[var(--text)]" style={{lineHeight:1.1}}>ROOMIX <span className="text-[var(--accent)]">3D</span></h1>
            <p className="text-[var(--muted)] mt-3 max-w-xl leading-relaxed text-[15px]">
              Design beautiful rooms in real 3D. Scan, build manually, furnish, and refine — all on your device.
            </p>
            <div className="mt-6 flex flex-col sm:flex-row gap-3">
              <button onClick={handleNew} className="btn btn-primary justify-center sm:justify-start px-5 py-3.5 text-[15px]">
                <Plus size={18} /> Create New Room
              </button>
              <button onClick={() => setView('rooms')} className="btn justify-center sm:justify-start px-5 py-3.5">
                <FolderOpen size={18} /> My Projects
              </button>
              {active && !active.reconstruction.status.includes('analyzing') ? (
                <button onClick={() => suggestDesign()} className="btn justify-center sm:justify-start px-5 py-3.5" style={{background: 'var(--accent)', color: '#fff'}}>
                  <Sparkles size={16} /> AI Design
                </button>
              ) : null}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-8">
          <ActionCard icon={<ScanLine size={20} />} title="Scan My Room" desc="Upload photos or video" onClick={() => setView('scan')} tint="#f3eee8" />
          <ActionCard icon={<ImagePlus size={20} />} title="Import Photos" desc="Use room images" onClick={() => setView('scan')} tint="#f1eee9" />
          <ActionCard icon={<PenTool size={20} />} title="Create Manually" desc="Set dimensions yourself" onClick={handleManual} tint="#f3efe9" />
          <ActionCard icon={<Armchair size={20} />} title="Furniture Library" desc="Browse 3D items" onClick={() => setView('furniture')} tint="#f4f0ea" />
        </div>

        <div className="flex items-center justify-between mb-4 gap-3">
          <h2 className="text-lg font-semibold flex items-center gap-2"><Clock size={18} className="text-[var(--muted)]" /> Recent Projects</h2>
          <button className="btn btn-ghost btn-sm" onClick={() => setView('rooms')}>View all <ArrowRight size={14} /></button>
        </div>

        {recent.length === 0 ? (
          <div className="panel p-10 sm:p-14 text-center">
            <div className="w-16 h-16 rounded-2xl bg-[#f3eee7] text-[var(--accent)] flex items-center justify-center mx-auto mb-4"><PenTool size={28} /></div>
            <div className="text-lg font-semibold mb-2">Your first room starts here</div>
            <p className="text-[var(--muted)] mb-6 max-w-sm mx-auto">Create a room, place real 3D furniture, and save it locally on your device.</p>
            <button className="btn btn-primary" onClick={handleNew}><Plus size={16} /> Create your first room</button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
            {recent.map(p => (
              <div key={p.id} className="panel overflow-hidden group">
                <button onClick={() => openProject(p.id)} className="w-full text-left">
                  <div className="h-40 bg-gradient-to-br from-[#ece7df] to-[#ddd6cb] border-b border-[var(--line)] flex items-center justify-center relative">
                    <RoomMiniPreview name={p.name} />
                    <div className="absolute top-3 right-3 text-[10px] px-2.5 py-1 rounded-full bg-white/80 text-[#6b6258] border border-white/90 font-medium capitalize">{p.style}</div>
                  </div>
                  <div className="p-4">
                    <div className="font-semibold truncate text-[15px]">{p.name}</div>
                    <div className="text-xs text-[var(--muted)] mt-1.5">{formatMeters(p.room.width)} × {formatMeters(p.room.length)} · {p.items.length} items</div>
                    <div className="text-[11px] text-[#8a8f95] mt-2">Updated {new Date(p.updatedAt).toLocaleString()}</div>
                  </div>
                </button>
                <div className="px-4 pb-4 flex gap-2">
                  <button className="btn btn-sm flex-1" onClick={() => openProject(p.id)}>Open</button>
                  <button className="btn btn-sm btn-icon" title="Duplicate" onClick={() => duplicateProject(p.id)} aria-label="Duplicate">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
                  </button>
                  <button className="btn btn-sm btn-icon btn-danger" title="Delete" aria-label="Delete"
                    onClick={() => askConfirm(`Delete "${p.name}"? This cannot be undone.`, () => removeProject(p.id))}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="mt-10 panel p-5 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <div className="font-semibold">Ready on your device</div>
            <p className="text-sm text-[var(--muted)] mt-1">Projects save locally. You can also install Roomix 3D from your browser for a full-screen app experience.</p>
          </div>
          <button className="btn" onClick={() => setView('settings')}>Open settings</button>
        </div>
      </div>
    </div>
  );
}

function ActionCard({ icon, title, desc, onClick, tint }: { icon: any; title: string; desc: string; onClick: () => void; tint: string }) {
  return (
    <button onClick={onClick} className="panel p-4 sm:p-5 text-left hover:border-[#d6c8b5] transition-all active:scale-[0.99]">
      <div className="w-11 h-11 rounded-14 rounded-xl flex items-center justify-center mb-4 text-[var(--accent)]" style={{background:tint}}>{icon}</div>
      <div className="font-semibold text-[14px] sm:text-[15px] leading-snug">{title}</div>
      <div className="text-xs text-[var(--muted)] mt-1.5 leading-relaxed">{desc}</div>
    </button>
  );
}

function RoomMiniPreview({ name }: { name: string }) {
  return (
    <svg width="180" height="110" viewBox="0 0 160 100" className="opacity-90">
      <defs>
        <linearGradient id="g1" x1="0" x2="1">
          <stop offset="0%" stopColor="#c8b79f" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#9a7a4d" stopOpacity="0.35" />
        </linearGradient>
      </defs>
      <path d="M30 35 L80 15 L130 35 L130 75 L80 92 L30 75 Z" fill="url(#g1)" stroke="#a89279" strokeWidth="1.4" />
      <path d="M80 52 L130 35 L130 75 L80 92 Z" fill="#000" fillOpacity="0.06" />
      <path d="M30 35 L80 52 L80 92 L30 75 Z" fill="#fff" fillOpacity="0.08" />
      <path d="M30 35 L80 52 L130 35" fill="none" stroke="#b9aa96" strokeWidth="1" />
      <text x="80" y="60" textAnchor="middle" fontSize="7.5" fill="#6f655a" style={{fontFamily:'Manrope, sans-serif', fontWeight:600}}>{name.slice(0, 18)}</text>
    </svg>
  );
}
