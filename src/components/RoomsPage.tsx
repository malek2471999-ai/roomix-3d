import { useState } from 'react';
import { PencilRuler, Copy, Trash2, Plus, FolderOpen } from 'lucide-react';
import { useApp } from '../store/useApp';
import { formatMeters, roomArea } from '../utils';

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
    <div className="h-full overflow-auto p-6">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-semibold">My Rooms</h1>
            <p className="text-[var(--muted)] mt-1">All your saved room projects, stored locally in this browser.</p>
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
          <div className="panel overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-[#1a1d20] text-[var(--muted)] text-xs uppercase tracking-wider">
                <tr>
                  <th className="text-left px-4 py-3 font-semibold">Name</th>
                  <th className="text-left px-4 py-3 font-semibold">Dimensions</th>
                  <th className="text-left px-4 py-3 font-semibold">Area</th>
                  <th className="text-left px-4 py-3 font-semibold">Items</th>
                  <th className="text-left px-4 py-3 font-semibold">Updated</th>
                  <th className="text-right px-4 py-3 font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody>
                {projects.map(p => (
                  <tr key={p.id} className="border-t border-[var(--line)] hover:bg-white/[0.02]">
                    <td className="px-4 py-3">
                      {renaming === p.id ? (
                        <div className="flex items-center gap-2">
                          <input value={nameVal} onChange={e => setNameVal(e.target.value)} className="h-8 text-sm w-48" onKeyDown={e => { if (e.key === 'Enter') commitRename(); if (e.key === 'Escape') setRenaming(null); }} autoFocus />
                          <button className="btn btn-sm btn-primary" onClick={commitRename}>Save</button>
                          <button className="btn btn-sm" onClick={() => setRenaming(null)}>Cancel</button>
                        </div>
                      ) : (
                        <button className="font-medium hover:text-[var(--accent)] text-left" onClick={() => startRename(p.id, p.name)} title="Click to rename">
                          {p.name}
                        </button>
                      )}
                      <div className="text-[11px] text-[var(--muted)] mt-0.5 capitalize">{p.style} style</div>
                    </td>
                    <td className="px-4 py-3 text-[var(--muted)]">{formatMeters(p.room.width)} × {formatMeters(p.room.length)} × {formatMeters(p.room.height)}</td>
                    <td className="px-4 py-3 text-[var(--muted)]">{roomArea(p.room).toFixed(1)} m²</td>
                    <td className="px-4 py-3 text-[var(--muted)]">{p.items.length}</td>
                    <td className="px-4 py-3 text-[var(--muted)]">{new Date(p.updatedAt).toLocaleString()}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-2">
                        <button className="btn btn-sm" onClick={() => openProject(p.id)}><PencilRuler size={14} /> Open</button>
                        <button className="btn btn-sm btn-icon" title="Duplicate" onClick={() => duplicateProject(p.id)}><Copy size={14} /></button>
                        <button className="btn btn-sm btn-icon btn-danger" title="Delete" onClick={() => { if (confirm(`Delete "${p.name}"? This cannot be undone.`)) removeProject(p.id); }}><Trash2 size={14} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
