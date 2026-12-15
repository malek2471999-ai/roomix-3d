import { Plus, FolderOpen, ScanLine, PencilRuler, Clock, Trash2, Copy } from 'lucide-react';
import { useApp } from '../store/useApp';
import { formatMeters } from '../utils';

export default function Dashboard() {
  const { projects, newProject, openProject, setView, duplicateProject, removeProject } = useApp();
  const recent = projects.slice(0, 4);

  const handleNew = async () => { await newProject('My Room'); };

  return (
    <div className="h-full overflow-auto p-6">
      <div className="max-w-6xl mx-auto">
        <div className="mb-8">
          <h1 className="text-2xl font-semibold tracking-tight">Design your space in 3D</h1>
          <p className="text-[var(--muted)] mt-2 max-w-2xl">Create a room, scan or upload photos, furnish it with real 3D objects, and export your design. Everything is saved locally on your device.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <button onClick={handleNew} className="panel p-5 text-left hover:border-[var(--accent)] transition-colors group">
            <div className="w-10 h-10 rounded-lg bg-[#2a2721] text-[var(--accent)] flex items-center justify-center mb-4 group-hover:bg-[#3a3428]"><Plus size={20} /></div>
            <div className="font-medium mb-1">Create New Room</div>
            <div className="text-sm text-[var(--muted)]">Start from scratch with manual dimensions and build in 3D.</div>
          </button>
          <button onClick={() => setView('scan')} className="panel p-5 text-left hover:border-[var(--accent)] transition-colors group">
            <div className="w-10 h-10 rounded-lg bg-[#21282a] text-[#8fb7c2] flex items-center justify-center mb-4 group-hover:bg-[#283437]"><ScanLine size={20} /></div>
            <div className="font-medium mb-1">Scan / Upload Room</div>
            <div className="text-sm text-[var(--muted)]">Upload photos or video, prepare for reconstruction, or import a 3D model.</div>
          </button>
          <button onClick={() => setView('rooms')} className="panel p-5 text-left hover:border-[var(--accent)] transition-colors group">
            <div className="w-10 h-10 rounded-lg bg-[#23282d] text-[#a8b8c8] flex items-center justify-center mb-4 group-hover:bg-[#2b3238]"><FolderOpen size={20} /></div>
            <div className="font-medium mb-1">Open My Projects</div>
            <div className="text-sm text-[var(--muted)]">Continue working on a saved room project.</div>
          </button>
        </div>

        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold flex items-center gap-2"><Clock size={18} className="text-[var(--muted)]" /> Recent Projects</h2>
          <button className="btn btn-ghost btn-sm" onClick={() => setView('rooms')}>View all</button>
        </div>

        {recent.length === 0 ? (
          <div className="panel p-10 text-center">
            <div className="text-[var(--muted)] mb-3">No projects yet.</div>
            <button className="btn btn-primary" onClick={handleNew}><Plus size={16} /> Create your first room</button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
            {recent.map(p => (
              <div key={p.id} className="panel overflow-hidden group">
                <button onClick={() => openProject(p.id)} className="w-full text-left">
                  <div className="h-36 bg-gradient-to-br from-[#2a2e33] to-[#1a1d20] border-b border-[var(--line)] flex items-center justify-center relative">
                    <RoomMiniPreview name={p.name} />
                    <div className="absolute top-2 right-2 text-[10px] px-2 py-1 rounded bg-black/30 text-[#d6d9dc] border border-white/10">{p.style}</div>
                  </div>
                  <div className="p-4">
                    <div className="font-medium truncate">{p.name}</div>
                    <div className="text-xs text-[var(--muted)] mt-1">{formatMeters(p.room.width)} × {formatMeters(p.room.length)} · {p.items.length} items</div>
                    <div className="text-[11px] text-[#7f8790] mt-2">Updated {new Date(p.updatedAt).toLocaleString()}</div>
                  </div>
                </button>
                <div className="px-3 pb-3 flex gap-2">
                  <button className="btn btn-sm flex-1 justify-center" onClick={() => openProject(p.id)}><PencilRuler size={14} /> Open</button>
                  <button className="btn btn-sm btn-icon" title="Duplicate" onClick={() => duplicateProject(p.id)}><Copy size={14} /></button>
                  <button className="btn btn-sm btn-icon btn-danger" title="Delete" onClick={() => { if (confirm(`Delete "${p.name}"? This cannot be undone.`)) removeProject(p.id); }}><Trash2 size={14} /></button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function RoomMiniPreview({ name }: { name: string }) {
  // simple decorative schematic, not fake scan data
  return (
    <svg width="160" height="100" viewBox="0 0 160 100" className="opacity-90">
      <defs>
        <linearGradient id="g1" x1="0" x2="1">
          <stop offset="0%" stopColor="#7e8b97" stopOpacity="0.5" />
          <stop offset="100%" stopColor="#c2a46d" stopOpacity="0.35" />
        </linearGradient>
      </defs>
      <path d="M30 35 L80 15 L130 35 L130 75 L80 92 L30 75 Z" fill="url(#g1)" stroke="#8a939b" strokeWidth="1.5" />
      <path d="M80 52 L130 35 L130 75 L80 92 Z" fill="#000" fillOpacity="0.12" />
      <path d="M30 35 L80 52 L80 92 L30 75 Z" fill="#fff" fillOpacity="0.03" />
      <path d="M30 35 L80 52 L130 35" fill="none" stroke="#b9c2ca" strokeWidth="1" />
      <text x="80" y="58" textAnchor="middle" fontSize="8" fill="#cfd6dc" style={{fontFamily:'Inter, sans-serif'}}>{name.slice(0, 16)}</text>
    </svg>
  );
}
