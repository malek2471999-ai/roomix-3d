import { useState } from 'react';
import { PencilRuler, Copy, Trash2, Plus, FolderOpen } from 'lucide-react';
import { useApp } from '../store/useApp';
import { formatMeters, roomArea } from '../utils';
import { askConfirm } from '../App';

export default function RoomsPage() {
  const { projects, openProject, duplicateProject, removeProject, newProject, renameProject } = useApp();
  const [renaming, setRenaming] = useState<string | null>(null);
  const [nameVal, setNameVal] = useState('');

  const startRename = (id: string, current: string) => { setRenaming(id); setNameVal(current); };
  const commitRename = async () => {
    if (renaming && nameVal.trim()) await renameProject(renaming, nameVal.trim());
    setRenaming(null);
  };

  return (
    <div className="h-full surface-scroll safe-bottom-pad">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6">
        <div className="flex items-start justify-between gap-4 mb-6 flex-wrap">
          <div>
            <h1 className="text-2xl font-semibold">My Projects</h1>
            <p className="text-[var(--muted)] mt-1">Your rooms, saved locally on this device.</p>
          </div>
          <button className="btn btn-primary" onClick={() => newProject('My Room')}><Plus size={16} /> New Room</button>
        </div>

        {projects.length === 0 ? (
          <div className="panel p-12 text-center">
            <FolderOpen size={36} className="mx-auto text-[var(--muted)] mb-3" />
            <div className="text-lg font-medium mb-1">No saved rooms</div>
            <p className="text-[var(--muted)] mb-4">Create a new room project to get started.</p>
            <button className="btn btn-primary" onClick={() => newProject('My Room')}><Plus size={16} /> Create Room</button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3">
            {projects.map(p => (
              <div key={p.id} className="panel p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-4">
                <button onClick={() => openProject(p.id)} className="flex items-center gap-4 flex-1 min-w-0 text-left">
                  <div className="w-16 h-16 rounded-2xl bg-[#efe9e1] border border-[var(--line)] flex items-center justify-center shrink-0">
                    <PencilRuler size={22} className="text-[var(--accent)]" />
                  </div>
                  <div className="min-w-0 flex-1">
                    {renaming === p.id ? (
                      <div className="flex items-center gap-2 flex-wrap" onClick={(e)=>e.stopPropagation()}>
                        <input value={nameVal} onChange={e => setNameVal(e.target.value)} className="h-10 text-sm w-48" onKeyDown={e => { if (e.key === 'Enter') commitRename(); if (e.key === 'Escape') setRenaming(null); }} autoFocus />
                        <button className="btn btn-sm btn-primary" onClick={commitRename}>Save</button>
                        <button className="btn btn-sm" onClick={() => setRenaming(null)}>Cancel</button>
                      </div>
                    ) : (
                      <div className="font-semibold truncate">{p.name}</div>
                    )}
                    <div className="text-xs text-[var(--muted)] mt-1 flex flex-wrap gap-x-3 gap-y-1">
                      <span>{formatMeters(p.room.width)} × {formatMeters(p.room.length)} × {formatMeters(p.room.height)}</span>
                      <span>{roomArea(p.room).toFixed(1)} m²</span>
                      <span>{p.items.length} items</span>
                      <span className="capitalize">{p.style}</span>
                    </div>
                    <div className="text-[11px] text-[#8a8f95] mt-1.5">Updated {new Date(p.updatedAt).toLocaleString()}</div>
                  </div>
                </button>
                <div className="flex items-center gap-2 sm:shrink-0">
                  <button className="btn btn-sm flex-1 sm:flex-none" onClick={() => openProject(p.id)}>Open</button>
                  <button className="btn btn-sm" onClick={() => startRename(p.id, p.name)}>Rename</button>
                  <button className="btn btn-sm btn-icon" title="Duplicate" onClick={() => duplicateProject(p.id)}><Copy size={15} /></button>
                  <button className="btn btn-sm btn-icon btn-danger" title="Delete" onClick={() => askConfirm(`Delete "${p.name}"? This cannot be undone.`, () => removeProject(p.id))}><Trash2 size={15} /></button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
