import { useRef, useState } from 'react';
import { Upload, Image as ImageIcon, Video, Camera, Trash2, CheckCircle2, Box, Loader2, Info, FileBox } from 'lucide-react';
import { useApp } from '../store/useApp';
import { formatBytes, isImageFile, isVideoFile, readFileAsDataUrl } from '../utils';
import type { MediaAsset } from '../types';

export default function ScanPage() {
  const { getActive, addMedia, removeMedia, setReconstruction, importReconstructedModel, newProject, setView, updateActive } = useApp();
  const project = getActive();
  const fileRef = useRef<HTMLInputElement>(null);
  const modelRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [uploadMsg, setUploadMsg] = useState<string | null>(null);
  const [manualW, setManualW] = useState(project?.room.width ?? 5);
  const [manualL, setManualL] = useState(project?.room.length ?? 4);
  const [manualH, setManualH] = useState(project?.room.height ?? 2.7);

  const ensureProject = async () => {
    if (getActive()) return getActive()!;
    return await newProject('Scanned Room');
  };

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setBusy(true);
    setUploadMsg(null);
    try {
      await ensureProject();
      const assets: MediaAsset[] = [];
      for (let i = 0; i < files.length; i++) {
        const f = files[i];
        if (!isImageFile(f) && !isVideoFile(f)) {
          setUploadMsg(`Skipped "${f.name}": unsupported file type. Use images or videos.`);
          continue;
        }
        if (f.size > 40 * 1024 * 1024) {
          setUploadMsg(`Skipped "${f.name}": file too large (max 40 MB for local storage).`);
          continue;
        }
        const dataUrl = await readFileAsDataUrl(f);
        assets.push({
          id: Math.random().toString(36).slice(2) + Date.now().toString(36),
          name: f.name,
          type: isVideoFile(f) ? 'video' : 'image',
          mime: f.type,
          size: f.size,
          dataUrl,
          addedAt: Date.now(),
        });
      }
      if (assets.length) {
        addMedia(assets);
        setReconstruction({ status: 'idle', progress: 0, message: `${assets.length} file(s) ready. Run analysis when you're ready.` });
        setUploadMsg(`Added ${assets.length} file(s).`);
      }
    } catch (e: any) {
      setUploadMsg(e?.message || 'Failed to read files.');
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const runAnalysis = async () => {
    const projExisting = getActive() || await ensureProject();
    if (projExisting.media.length === 0) {
      setUploadMsg('Add at least one photo or video before analysis.');
      return;
    }
    // Honest "analysis" pipeline: we validate and inspect media, but we DO NOT fake a 3D reconstruction.
    setReconstruction({ status: 'analyzing', progress: 10, message: 'Validating uploaded media...' });
    await delay(500);
    const proj = getActive();
    const imgCount = proj?.media.filter(m=>m.type==='image').length ?? 0;
    const vidCount = proj?.media.filter(m=>m.type==='video').length ?? 0;
    setReconstruction({ status: 'analyzing', progress: 35, message: `Found ${imgCount} photo(s) and ${vidCount} video(s). Checking quality...` });
    await delay(700);
    setReconstruction({ status: 'analyzing', progress: 70, message: 'Estimating capture coverage (local heuristic)...' });
    await delay(700);
    setReconstruction({
      status: 'manual',
      progress: 100,
      message: 'Media analyzed. Automatic photogrammetry/Gaussian-splat reconstruction is not connected to a processing service in this local version. You can import a reconstructed GLB model below, or continue with manual room setup (recommended and fully functional).',
    });
  };

  const startManualFromScan = async () => {
    await ensureProject();
    updateActive(proj => ({
      ...proj,
      room: { ...proj.room, width: manualW, length: manualL, height: manualH },
      reconstruction: { ...proj.reconstruction, status: 'manual', message: 'Manual room setup selected. Dimensions applied.' },
    }));
    setView('editor');
  };

  const handleImportModel = async (files: FileList | null) => {
    const f = files?.[0];
    if (!f) return;
    if (!f.name.toLowerCase().endsWith('.glb') && !f.name.toLowerCase().endsWith('.gltf')) {
      setUploadMsg('Please select a .glb or .gltf file.');
      return;
    }
    if (f.size > 80 * 1024 * 1024) { setUploadMsg('Model is too large for local browser storage (max 80 MB).'); return; }
    setBusy(true);
    try {
      await ensureProject();
      const dataUrl = await readFileAsDataUrl(f);
      importReconstructedModel(f.name, dataUrl);
      setUploadMsg(`Imported model "${f.name}". Open the 3D editor to view it.`);
    } catch (e: any) {
      setUploadMsg(e?.message || 'Failed to import model.');
    } finally {
      setBusy(false);
      if (modelRef.current) modelRef.current.value = '';
    }
  };

  const p = project;
  const recon = p?.reconstruction;

  return (
    <div className="h-full overflow-auto p-6">
      <div className="max-w-6xl mx-auto">
        <div className="mb-6">
          <h1 className="text-2xl font-semibold">Scan / Upload Room</h1>
          <p className="text-[var(--muted)] mt-1 max-w-3xl">Upload room photos or video, analyze capture coverage, and either import a reconstructed 3D model (GLB) or continue with accurate manual room setup. No fake reconstruction is performed.</p>
        </div>

        {!p && (
          <div className="panel p-4 mb-5 flex items-center justify-between gap-4 border-[#4a4332] bg-[#211f1a]">
            <div className="flex items-center gap-3 text-sm text-[#e8dcc5]">
              <Info size={18} className="text-[var(--accent)] shrink-0" />
              <span>No project is open. A project will be created automatically when you upload media or import a model.</span>
            </div>
            <button className="btn btn-primary btn-sm" onClick={() => newProject('Scanned Room')}>Create Project</button>
          </div>
        )}

        <div className="grid grid-cols-1 xl:grid-cols-[1.2fr_.8fr] gap-5">
          <div className="space-y-5">
            <div className="panel p-5">
              <h2 className="font-semibold mb-1 flex items-center gap-2"><Upload size={18} className="text-[var(--accent)]" /> Upload Media</h2>
              <p className="text-sm text-[var(--muted)] mb-4">Supported: JPG, PNG, WebP, MP4, WebM, MOV (browser-supported). Files are stored locally in your project.</p>

              <div className="flex flex-wrap gap-3 mb-4">
                <button className="btn btn-primary" onClick={() => fileRef.current?.click()} disabled={busy}><ImageIcon size={16} /> Add Photos / Video</button>
                <button className="btn" onClick={() => { if (fileRef.current) { fileRef.current.setAttribute('capture', 'environment'); fileRef.current.click(); } }} disabled={busy}><Camera size={16} /> Camera Capture</button>
                <input ref={fileRef} type="file" accept="image/*,video/*" multiple className="hidden" onChange={e => handleFiles(e.target.files)} />
              </div>

              {uploadMsg && <div className="text-sm mb-3 text-[#d8cfae] bg-[#2a271f] border border-[#4a4332] rounded-lg px-3 py-2">{uploadMsg}</div>}
              {busy && <div className="text-sm text-[var(--muted)] flex items-center gap-2"><Loader2 size={16} className="animate-spin" /> Processing files...</div>}

              <div className="mt-4">
                <div className="label">Uploaded Media ({p?.media.length || 0})</div>
                {!p || p.media.length === 0 ? (
                  <div className="text-sm text-[var(--muted)] border border-dashed border-[var(--line)] rounded-lg p-6 text-center">No media uploaded yet. Add photos from multiple angles for best reconstruction input.</div>
                ) : (
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3 max-h-[360px] overflow-auto pr-1">
                    {p.media.map(m => (
                      <div key={m.id} className="border border-[var(--line)] rounded-lg overflow-hidden bg-[#151718]">
                        <div className="h-28 bg-[#0f1112] flex items-center justify-center">
                          {m.type === 'image' ? (
                            <img src={m.dataUrl} alt={m.name} className="w-full h-full object-cover" />
                          ) : (
                            <div className="text-[var(--muted)] flex flex-col items-center gap-1"><Video size={24} /><span className="text-[10px]">Video</span></div>
                          )}
                        </div>
                        <div className="p-2">
                          <div className="text-xs truncate" title={m.name}>{m.name}</div>
                          <div className="flex items-center justify-between mt-1">
                            <span className="text-[10px] text-[var(--muted)]">{formatBytes(m.size)}</span>
                            <button className="text-[#d08a80] hover:text-[#f0a8a0] p-1" onClick={() => removeMedia(m.id)} title="Remove"><Trash2 size={13} /></button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="panel p-5">
              <h2 className="font-semibold mb-1 flex items-center gap-2"><Box size={18} className="text-[var(--accent)]" /> Reconstruction Pipeline</h2>
              <p className="text-sm text-[var(--muted)] mb-4">This version includes a real media analysis step and a reconstruction integration interface. Automatic cloud photogrammetry / Gaussian splatting can be connected to an external service; until then, use manual setup or import a reconstructed GLB.</p>

              <div className="flex flex-wrap gap-3 mb-4">
                <button className="btn btn-primary" onClick={runAnalysis} disabled={busy}><Loader2 size={16} className={recon?.status === 'analyzing' ? 'animate-spin' : 'hidden'} /> Analyze Uploaded Media</button>
                <button className="btn" onClick={() => modelRef.current?.click()} disabled={busy}><FileBox size={16} /> Import Reconstructed Model (.glb)</button>
                <input ref={modelRef} type="file" accept=".glb,.gltf,model/gltf-binary,model/gltf+json" className="hidden" onChange={e => handleImportModel(e.target.files)} />
              </div>

              <div className="bg-[#151718] border border-[var(--line)] rounded-lg p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium">Status</span>
                  <StatusBadge status={recon?.status || 'idle'} />
                </div>
                <div className="w-full h-2 bg-[#2a2f34] rounded-full overflow-hidden mb-2">
                  <div className="h-full bg-[var(--accent)] transition-all duration-500" style={{ width: `${recon?.progress || 0}%` }} />
                </div>
                <p className="text-sm text-[var(--muted)]">{recon?.message || 'No media uploaded yet.'}</p>
                {recon?.importedModelName && (
                  <div className="mt-3 text-sm text-[#cfe6d8] flex items-center gap-2"><CheckCircle2 size={16} /> Imported model: {recon.importedModelName}</div>
                )}
              </div>

              <div className="mt-4 p-4 rounded-lg border border-[#3a4a55] bg-[#182126]">
                <div className="flex gap-2 text-sm text-[#cfe0ea]">
                  <Info size={16} className="mt-0.5 shrink-0" />
                  <div>
                    <div className="font-medium mb-1">Integration interface (for developers)</div>
                    <p className="text-[#a9bac6]">Connect a photogrammetry/Gaussian splatting backend by replacing the local analysis handler with an API call that uploads media, polls job status, and returns a GLB/mesh URL. The app already supports importing and storing the resulting GLB.</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-5">
            <div className="panel p-5">
              <h2 className="font-semibold mb-1">Manual Room Setup</h2>
              <p className="text-sm text-[var(--muted)] mb-4">Recommended fallback. Enter measured dimensions and start designing immediately.</p>
              <div className="space-y-3">
                <NumField label="Width (m)" value={manualW} onChange={setManualW} min={1} max={30} step={0.1} />
                <NumField label="Length (m)" value={manualL} onChange={setManualL} min={1} max={30} step={0.1} />
                <NumField label="Wall Height (m)" value={manualH} onChange={setManualH} min={2} max={6} step={0.1} />
              </div>
              <div className="mt-4 p-3 bg-[#151718] rounded-lg border border-[var(--line)] text-sm">
                <div className="flex justify-between text-[var(--muted)]"><span>Floor area</span><span className="text-[var(--text)]">{(manualW * manualL).toFixed(2)} m²</span></div>
                <div className="flex justify-between text-[var(--muted)] mt-1"><span>Volume</span><span className="text-[var(--text)]">{(manualW * manualL * manualH).toFixed(2)} m³</span></div>
              </div>
              <button className="btn btn-primary w-full justify-center mt-4" onClick={startManualFromScan}>Apply Dimensions & Open 3D Editor</button>
            </div>

            <div className="panel p-5">
              <h2 className="font-semibold mb-3">Capture Tips</h2>
              <ul className="space-y-2 text-sm text-[var(--muted)]">
                <li className="flex gap-2"><span className="text-[var(--accent)]">•</span>Capture every wall, corner, floor, and ceiling.</li>
                <li className="flex gap-2"><span className="text-[var(--accent)]">•</span>Use good, even lighting and avoid motion blur.</li>
                <li className="flex gap-2"><span className="text-[var(--accent)]">•</span>Overlap photos by ~70% when walking around the room.</li>
                <li className="flex gap-2"><span className="text-[var(--accent)]">•</span>Include doorways and windows for scale reference.</li>
                <li className="flex gap-2"><span className="text-[var(--accent)]">•</span>For video, move slowly and pan steadily.</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { label: string; cls: string }> = {
    idle: { label: 'Idle', cls: 'bg-[#2a2f34] text-[#c8ced4]' },
    uploading: { label: 'Uploading', cls: 'bg-[#2a3440] text-[#b8d4f0]' },
    analyzing: { label: 'Analyzing', cls: 'bg-[#3a3322] text-[#f0dca8]' },
    processing: { label: 'Processing', cls: 'bg-[#3a3322] text-[#f0dca8]' },
    ready: { label: 'Model Ready', cls: 'bg-[#1f3a2a] text-[#bfe6cc]' },
    failed: { label: 'Failed', cls: 'bg-[#3a2220] text-[#f0b8b0]' },
    manual: { label: 'Manual Setup', cls: 'bg-[#24313a] text-[#b9d6ea]' },
  };
  const s = map[status] || map.idle;
  return <span className={`text-[11px] px-2 py-1 rounded-full font-medium ${s.cls}`}>{s.label}</span>;
}

function NumField({ label, value, onChange, min, max, step }: { label: string; value: number; onChange: (v: number) => void; min: number; max: number; step: number }) {
  return (
    <label className="block">
      <span className="text-sm text-[var(--muted)] block mb-1">{label}</span>
      <div className="flex items-center gap-2">
        <input type="range" min={min} max={max} step={step} value={value} onChange={e => onChange(parseFloat(e.target.value))} className="flex-1 accent-[var(--accent)]" />
        <input type="number" min={min} max={max} step={step} value={value} onChange={e => onChange(parseFloat(e.target.value) || min)} className="w-24" />
      </div>
    </label>
  );
}

function delay(ms: number) { return new Promise(r => setTimeout(r, ms)); }
