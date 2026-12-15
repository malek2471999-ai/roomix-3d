import { useApp } from '../store/useApp';
import { downloadText } from '../utils';
import { deleteProject } from '../storage/db';
import { Trash2, Download, Info, ShieldCheck } from 'lucide-react';

export default function SettingsPage() {
  const { projects, refreshProjects } = useApp();

  const exportAll = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      app: 'Roomix 3D',
      version: 1,
      projects,
    };
    downloadText(JSON.stringify(payload, null, 2), `roomix-all-projects-${new Date().toISOString().slice(0,10)}.json`);
  };

  const clearAll = async () => {
    if (!confirm('Delete ALL Roomix projects from this browser? This cannot be undone.')) return;
    for (const p of projects) await deleteProject(p.id);
    await refreshProjects();
    alert('All local projects were deleted.');
  };

  return (
    <div className="h-full overflow-auto p-6">
      <div className="max-w-4xl mx-auto space-y-5">
        <div>
          <h1 className="text-2xl font-semibold">Settings</h1>
          <p className="text-[var(--muted)] mt-1">Manage local data, exports, and app information.</p>
        </div>

        <div className="panel p-5">
          <h2 className="font-semibold mb-3 flex items-center gap-2"><ShieldCheck size={18} className="text-[var(--accent)]" /> Local Storage</h2>
          <p className="text-sm text-[var(--muted)] mb-4">Roomix 3D stores projects locally in your browser using IndexedDB. Your uploaded media and project data stay on this device unless you export them.</p>
          <div className="flex flex-wrap gap-3">
            <button className="btn" onClick={exportAll}><Download size={16} /> Export All Projects (JSON)</button>
            <button className="btn btn-danger" onClick={clearAll}><Trash2 size={16} /> Delete All Local Projects</button>
          </div>
          <div className="mt-4 text-sm text-[var(--muted)]">Projects stored: <span className="text-[var(--text)]">{projects.length}</span></div>
        </div>

        <div className="panel p-5">
          <h2 className="font-semibold mb-3 flex items-center gap-2"><Info size={18} className="text-[var(--accent)]" /> Reconstruction Integration</h2>
          <p className="text-sm text-[var(--muted)] mb-3">
            Automatic room reconstruction (photogrammetry / Gaussian splatting) is designed as an integration point. In this local-first version, the app performs real media validation/analysis and supports importing reconstructed models (GLB/GLTF). 
          </p>
          <div className="bg-[#151718] border border-[var(--line)] rounded-lg p-4 text-sm text-[var(--muted)] space-y-2">
            <div><span className="text-[var(--text)]">Expected backend flow:</span></div>
            <ol className="list-decimal pl-5 space-y-1">
              <li>Upload photos/video to a reconstruction service.</li>
              <li>Poll job status (queued / processing / done).</li>
              <li>Download resulting mesh or Gaussian splat asset.</li>
              <li>Import GLB into Roomix and align scale/dimensions.</li>
            </ol>
            <p className="pt-1">This keeps the UI honest: no fake scan results are generated.</p>
          </div>
        </div>

        <div className="panel p-5">
          <h2 className="font-semibold mb-3">About Roomix 3D</h2>
          <div className="text-sm text-[var(--muted)] space-y-2">
            <p><span className="text-[var(--text)]">Version:</span> 1.0.0 (local MVP)</p>
            <p><span className="text-[var(--text)]">Stack:</span> React, TypeScript, Vite, Tailwind CSS, Three.js, React Three Fiber, Drei, Zustand, IndexedDB.</p>
            <p><span className="text-[var(--text)]">Capabilities:</span> Manual room creation, 3D editing, furniture placement, materials/lighting, style presets, local save/load, PNG/GLB/JSON/report export, media upload and GLB import.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
