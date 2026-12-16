import { useApp } from '../store/useApp';
import { downloadText } from '../utils';
import { deleteProject } from '../storage/db';
import { Trash2, Download, Info, ShieldCheck, Smartphone, Sparkles } from 'lucide-react';
import { askConfirm } from '../App';

export default function SettingsPage() {
  const { projects, refreshProjects, setNotice, onboarded, resetOnboarding } = useApp();

  const exportAll = () => {
    downloadText(JSON.stringify({ exportedAt:new Date().toISOString(), app:'Roomix 3D', version:1, projects }, null, 2), `roomix-all-projects-${new Date().toISOString().slice(0,10)}.json`);
    setNotice('All projects exported as JSON.');
  };

  const clearAll = () => askConfirm('Delete ALL Roomix projects from this browser? This cannot be undone.', async () => {
    for (const p of projects) await deleteProject(p.id);
    await refreshProjects();
    setNotice('All local projects deleted.');
  });

  return (
    <div className="h-full surface-scroll safe-bottom-pad">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 space-y-5">
        <div>
          <h1 className="text-2xl font-semibold">Settings</h1>
          <p className="text-[var(--muted)] mt-1">Local data, installation, and app information.</p>
        </div>

        <div className="panel p-5">
          <h2 className="font-semibold flex items-center gap-2 mb-2"><Smartphone size={18} className="text-[var(--accent)]" /> Install the app</h2>
          <p className="text-sm text-[var(--muted)] leading-relaxed mb-4">Roomix 3D is a PWA. On Android Chrome: menu → “Install app”. On iPhone Safari: Share → “Add to Home Screen”. Data is saved locally on your device.</p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="stat"><div className="k">Offline</div><div className="v text-[15px]">Core screens</div></div>
            <div className="stat"><div className="k">Storage</div><div className="v text-[15px]">On device</div></div>
            <div className="stat"><div className="k">Projects</div><div className="v text-[15px]">{projects.length} saved</div></div>
          </div>
        </div>

        <div className="panel p-5">
          <h2 className="font-semibold flex items-center gap-2 mb-2"><ShieldCheck size={18} className="text-[var(--accent)]" /> Local Storage</h2>
          <p className="text-sm text-[var(--muted)] mb-4">Projects and uploaded media are stored in IndexedDB on this device. Export a JSON backup any time.</p>
          <div className="flex flex-col sm:flex-row gap-3">
            <button className="btn justify-center" onClick={exportAll}><Download size={16} /> Export All Projects</button>
            <button className="btn btn-danger justify-center" onClick={clearAll}><Trash2 size={16} /> Delete All Local Projects</button>
          </div>
        </div>

        <div className="panel p-5">
          <h2 className="font-semibold flex items-center gap-2 mb-2"><Sparkles size={18} className="text-[var(--accent)]" /> Onboarding</h2>
          <p className="text-sm text-[var(--muted)] mb-4">Short tips appear for first-time users.</p>
          <button className="btn" onClick={() => { resetOnboarding(); setNotice('Welcome tour restarted.'); }} disabled={!onboarded}>Replay onboarding</button>
        </div>

        <div className="panel p-5">
          <h2 className="font-semibold flex items-center gap-2 mb-2"><Info size={18} className="text-[var(--accent)]" /> Reconstruction</h2>
          <p className="text-sm text-[var(--muted)] leading-relaxed">Automatic photogrammetry / Gaussian splatting is an integration point. This local version performs real media inspection and supports importing a reconstructed GLB. No fake scan results are generated. Manual room setup is fully functional.</p>
        </div>

        <div className="panel p-5">
          <h2 className="font-semibold mb-2">About</h2>
          <div className="text-sm text-[var(--muted)] space-y-2">
            <p><span className="text-[var(--text)]">Version:</span> 1.1.0 (Mobile Premium)</p>
            <p><span className="text-[var(--text)]">Stack:</span> React, TypeScript, Vite, Tailwind CSS, Three.js, React Three Fiber, Zustand, IndexedDB, Capacitor, PWA.</p>
            <p><span className="text-[var(--text)]">Features:</span> 3D room editor, furniture library, scan/GLB import, manual setup, local projects, exports, PWA install, Android build.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
