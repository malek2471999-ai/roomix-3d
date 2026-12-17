import { useRef, useState, useEffect } from 'react';
import { Upload, Image as ImageIcon, Video, Camera, Trash2, CheckCircle2, Box, Loader2, Info, FileBox, Lightbulb } from 'lucide-react';
import { useApp } from '../store/useApp';
import { formatBytes, isImageFile, isVideoFile, readFileAsDataUrl } from '../utils';
import type { MediaAsset } from '../types';
import { AIProviderFactory } from '../ai/aiProvider';

export default function ScanPage() {
  const { getActive, addMedia, removeMedia, setReconstruction, importReconstructedModel, ensureActiveProject, setView, updateActive, setNotice } = useApp();
  const project = getActive();
  const fileRef = useRef<HTMLInputElement>(null);
  const modelRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [uploadMsg, setUploadMsg] = useState<string | null>(null);
  const [manualW, setManualW] = useState(project?.room.width ?? 5);
  const [manualL, setManualL] = useState(project?.room.length ?? 4);
  const [manualH, setManualH] = useState(project?.room.height ?? 2.7);

  const ensureProject = async () => ensureActiveProject('Scanned Room');

  // Generate unique session ID for phone connection
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [isConnecting, setIsConnecting] = useState(false);

  useEffect(() => {
    // Generate session ID when a project is active
    const generateId = () => crypto.randomUUID().slice(0, 8).toUpperCase();
    if (project) {
      setSessionId(generateId());
    }
  }, [project]);

  // URL for phone to open same session
  const sessionUrl = sessionId ? `${window.location.origin}/session/${sessionId}` : null;

  const handleFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    setBusy(true); setUploadMsg(null);
    try {
      await ensureProject();
      const assets: MediaAsset[] = [];
      for (let i = 0; i < files.length; i++) {
        const f = files[i];
        if (!isImageFile(f) && !isVideoFile(f)) { setUploadMsg(`Skipped "${f.name}": unsupported file type.`); continue; }
        if (f.size > 40 * 1024 * 1024) { setUploadMsg(`Skipped "${f.name}": file too large (max 40 MB).`); continue; }
        const dataUrl = await readFileAsDataUrl(f);
        assets.push({ id: Math.random().toString(36).slice(2)+Date.now().toString(36), name: f.name, type: isVideoFile(f)?'video':'image', mime: f.type, size: f.size, dataUrl, addedAt: Date.now() });
      }
      if (assets.length) {
        addMedia(assets);
        setReconstruction({ status: 'idle', progress: 0, message: `${assets.length} file(s) ready. Run analysis when you're ready.` });
        setUploadMsg(`Added ${assets.length} file(s).`);
        try { navigator.vibrate?.(10); } catch {}
      }
    } catch (e: any) { setUploadMsg(e?.message || 'Failed to read files.'); }
    finally { setBusy(false); if (fileRef.current) fileRef.current.value = ''; }
  };

  const runAnalysis = async () => {
    await ensureProject();
    const p = getActive();
    if (!p?.media.length) { setUploadMsg('Add at least one photo or video before analysis.'); return; }
    setReconstruction({ status: 'analyzing', progress: 10, message: 'Validating uploaded media…' });
    
    // Extract images from media assets
    const images: File[] = [];
    p?.media.filter(m => m.type === 'image').forEach(m => {
      try {
        const byteString = atob(m.dataUrl.split(',')[1]);
        const mime = m.mime || 'image/png';
        const ab = new ArrayBuffer(byteString.length);
        const ia = new Uint8Array(ab);
        for (let i = 0; i < byteString.length; i++) {
          ia[i] = byteString.charCodeAt(i);
        }
        const blob = new Blob([ab], { type: mime });
        const file = new File([blob], m.name, { type: mime });
        images.push(file);
      } catch {}
    });
    
    // Try AI provider for media analysis
    const result = await AIProviderFactory.processReconstruction('browser-vision', images);
    
    const proj = getActive();
    const imgCount = proj?.media.filter(m=>m.type==='image').length ?? 0;
    const vidCount = proj?.media.filter(m=>m.type==='video').length ?? 0;
    
    if (result?.status === 'success' && result.geometry.confidence > 0.5 && !result.geometry.verified) {
      // AI reconstruction provided estimates - show results but be honest
      setReconstruction({
        status: 'ready', progress: 100,
        message: `AI analysis complete: ${result.geometry.width.toFixed(1)}m x ${result.geometry.length.toFixed(1)}m x ${result.geometry.height.toFixed(1)}m. ` +
          `${result.furniture.length} furniture items detected. ` +
          `Confidence: ${(result.geometry.confidence*100).toFixed(0)}%. ` +
          `Automatic photogrammetry is not connected. ` +
          `Use manual setup to apply dimensions or import a GLB model to verify.`,
      });
      setNotice('AI analysis complete.');
    } else {
      // AI failed or insufficient data - be honest about limitations
      const confidenceInfo = result?.geometry?.confidence 
        ? `Confidence: ${(result.geometry.confidence*100).toFixed(0)}%`
        : 'Low confidence - manual verification recommended';
      
      const furnitureInfo = result?.furniture?.length > 0
        ? `${result.furniture.length} furniture item(s) detected with limited confidence.`
        : 'No furniture detected automatically.';
      
      setReconstruction({
        status: 'manual', progress: 100,
        message: `Media analyzed: ${imgCount} photo(s) and ${vidCount} video(s) received. ` +
          `${confidenceInfo}. ` +
          `${furnitureInfo} ` +
          `Automatic photogrammetry is not connected. ` +
          `Continue with manual room setup (fully functional) or import a GLB model below.`,
      });
      setNotice('Media analysis complete - using manual setup. AI limitations disclosed.');
    }
  };

  const startManualFromScan = async () => {
    await ensureProject();
    updateActive(proj => ({ ...proj, room: { ...proj.room, width: manualW, length: manualL, height: manualH }, reconstruction: { ...proj.reconstruction, status: 'manual', message: 'Manual room setup selected. Dimensions applied.' } }));
    try { navigator.vibrate?.(12); } catch {}
    setView('editor');
  };

  const handleImportModel = async (files: FileList | null) => {
    const f = files?.[0];
    if (!f) return;
    if (!/\.(glb|gltf)$/i.test(f.name)) { setUploadMsg('Please select a .glb or .gltf file.'); return; }
    if (f.size > 80 * 1024 * 1024) { setUploadMsg('Model too large for local storage (max 80 MB).'); return; }
    setBusy(true);
    try {
      await ensureProject();
      importReconstructedModel(f.name, await readFileAsDataUrl(f));
      setUploadMsg(`Imported model "${f.name}". Open the 3D editor to view it.`);
    } catch (e: any) { setUploadMsg(e?.message || 'Failed to import model.'); }
    finally { setBusy(false); if (modelRef.current) modelRef.current.value = ''; }
  };

  const p = project;
  const recon = p?.reconstruction;
  return (
    <div className="h-full surface-scroll safe-bottom-pad">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-5">
        <div>
          <h1 className="text-2xl font-semibold">Scan / Import Room</h1>
          <p className="text-[var(--muted)] mt-1 max-w-3xl leading-relaxed">Capture your room, analyze media locally, import a real reconstructed model, or build the room manually. No fake 3D results.</p>
        </div>

        <div className="panel p-5">
          <h2 className="font-semibold flex items-center gap-2"><Info size={18} className="text-[var(--accent)]" /> Capture Guide</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4">
            {['Capture every wall and corner.','Keep lighting even; avoid blur.','Overlap photos about 70%.','Include doors/windows for scale.','Move slowly when recording video.','Use the camera button for direct capture.'].map(t => (
              <div key={t} className="flex gap-2 text-[13px] text-[var(--muted)]"><span className="text-[var(--accent)] mt-1">•</span>{t}</div>
            ))}
          </div>
        </div>

        <div className="panel p-5">
          <h2 className="font-semibold flex items-center gap-2 mb-1"><Upload size={18} className="text-[var(--accent)]" /> Upload Media</h2>
          <p className="text-sm text-[var(--muted)] mb-4">Photos and videos are stored locally in the project. Camera capture uses your device camera when supported.</p>
          <div className="flex flex-col sm:flex-row gap-3 mb-3">
            <button className="btn btn-primary justify-center" onClick={() => fileRef.current?.click()} disabled={busy}><ImageIcon size={16} /> Add Photos / Video</button>
            <button className="btn justify-center" onClick={() => { fileRef.current?.setAttribute('capture','environment'); fileRef.current?.click(); }} disabled={busy}><Camera size={16} /> Open Camera</button>
            <input ref={fileRef} type="file" accept="image/*,video/*" multiple className="hidden" onChange={e => handleFiles(e.target.files)} />
          </div>
          {uploadMsg && <div className="text-sm rounded-xl px-3 py-2 mb-3 bg-[#f7f2e9] border border-[#e6d9c5] text-[#7a6548]">{uploadMsg}</div>}
          {busy && <div className="text-sm text-[var(--muted)] flex items-center gap-2 mb-3"><Loader2 size={16} className="animate-spin" /> Processing…</div>}

          {/* Phone Connection Section */}
          {sessionId && !isConnecting && (
            <div className="mt-4 panel p-5">
              <h2 className="font-semibold flex items-center gap-2 mb-1"><Share size={18} className="text-[var(--accent)]" /> Connect Phone</h2>
              <p className="text-sm text-[var(--muted)] mb-4">
                Display this session ID on your phone, or scan the code below to open the same project.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 items-center">
                <span className="text-sm font-medium text-[var(--ink)]">Session ID:</span>
                <input
                  type="text"
                  value={sessionId}
                  readOnly
                  className="flex-1 rounded-xl px-4 py-2 border border-[var(--line)] font-mono focus:ring-2 focus:ring-[var(--accent)] focus:border-transparent"
                  title="Copy and share with phone"
                />
                <button
                  onClick={() => navigator.clipboard?.writeText(sessionId)}
                  className="btn btn-soft text-sm px-4"
                  title="Copy to clipboard"
                >
                  Copy
                </button>
              </div>
              {sessionUrl && (
                <div className="mt-3">
                  <div className="text-xs text-[var(--muted)]">Open on phone:</div>
                  <a
                    href={sessionUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm text-[var(--accent)] underline underline-offset-2 cursor-pointer"
                  >
                    roomix.ai/session/{sessionId}
                  </a>
                  <p className="text-[10px] text-[var(--muted)] mt-1">
                    Both devices must be on the same Wi-Fi network for project sync.
                  </p>
                </div>
              )}
            </div>
          )}

          <div className="mt-4">
            <div className="label">Uploaded Media ({p?.media.length || 0})</div>
            {!p?.media.length ? (
              <div className="text-sm text-[var(--muted)] border border-dashed border-[var(--line)] rounded-xl p-8 text-center">No media yet. Add photos from multiple angles for best results.</div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                {p.media.map(m => (
                  <div key={m.id} className="border border-[var(--line)] rounded-xl overflow-hidden bg-[#faf8f5]">
                    <div className="h-28 bg-[#eeeae4] flex items-center justify-center">
                      {m.type==='image' ? <img src={m.dataUrl} alt={m.name} className="w-full h-full object-cover" /> : <div className="text-[var(--muted)] flex flex-col items-center gap-1"><Video size={22}/><span className="text-[10px]">Video</span></div>}
                    </div>
                    <div className="p-2">
                      <div className="text-xs truncate" title={m.name}>{m.name}</div>
                      <div className="flex items-center justify-between mt-1"><span className="text-[10px] text-[var(--muted)]">{formatBytes(m.size)}</span><button className="p-1 text-[#b45449]" onClick={()=>removeMedia(m.id)}><Trash2 size={13}/></button></div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="panel p-5">
            <h2 className="font-semibold flex items-center gap-2 mb-1"><Box size={18} className="text-[var(--accent)]" /> Reconstruction</h2>
            <p className="text-sm text-[var(--muted)] mb-4">Honest pipeline: local media inspection + GLB import or manual setup. Automatic photogrammetry is transparently limited; manual setup is fully functional.</p>
            <div className="flex flex-col sm:flex-row gap-3 mb-4">
              <button className="btn btn-primary justify-center" onClick={runAnalysis} disabled={busy}><Loader2 size={16} className={recon?.status==='analyzing'?'animate-spin':'hidden'} /> Analyze Media</button>
              <button className="btn justify-center" onClick={()=>modelRef.current?.click()} disabled={busy}><FileBox size={16} /> Import GLB Model</button>
              <input ref={modelRef} type="file" accept=".glb,.gltf" className="hidden" onChange={e=>handleImportModel(e.target.files)} />
            </div>
            <div className="rounded-xl border border-[var(--line)] bg-[var(--panel-2)] p-4">
              <div className="flex items-center justify-between mb-2"><span className="text-sm font-medium">Status</span><StatusBadge status={recon?.status||'idle'} /></div>
              <div className="w-full h-2 bg-[#e6e0d7] rounded-full overflow-hidden mb-2"><div className="h-full bg-[var(--accent)] transition-all duration-500" style={{width:`${recon?.progress||0}%`}} /></div>
              <p className="text-sm text-[var(--muted)] leading-relaxed">{recon?.message||'No media uploaded yet.'}</p>
              {recon?.importedModelName && <div className="mt-3 text-sm text-[#496657] flex items-center gap-2"><CheckCircle2 size={16}/> Imported: {recon.importedModelName}</div>}
            </div>
          </div>

          <div className="panel p-5">
            <h2 className="font-semibold flex items-center gap-2 mb-1"><Lightbulb size={18} className="text-[var(--accent)]" /> Manual Room Setup</h2>
            <p className="text-sm text-[var(--muted)] mb-4">Recommended fallback. Enter measured dimensions and start designing immediately.</p>
            <div className="space-y-4">
              <NumField label="Width (m)" value={manualW} onChange={setManualW} min={1} max={30} step={0.1} />
              <NumField label="Length (m)" value={manualL} onChange={setManualL} min={1} max={30} step={0.1} />
              <NumField label="Height (m)" value={manualH} onChange={setManualH} min={2} max={6} step={0.1} />
            </div>
            <div className="rounded-xl border border-[var(--line)] bg-[var(--panel-2)] p-3 text-sm">
              <div className="flex justify-between text-[var(--muted)]"><span>Floor area</span><span className="text-[var(--text)]">{(manualW*manualL).toFixed(2)} m²</span></div>
              <div className="flex justify-between text-[var(--muted)] mt-1"><span>Volume</span><span className="text-[var(--text)]">{(manualW*manualL*manualH).toFixed(2)} m³</span></div>
            </div>
            <button className="btn btn-primary w-full justify-center mt-4" onClick={startManualFromScan}>Apply Dimensions & Open Editor</button>
          </div>
        </div>
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string,{label:string;cls:string}> = {
    idle:{label:'Idle',cls:'bg-[#eeeae4] text-[#6b6258]'}, analyzing:{label:'Analyzing',cls:'bg-[#f7f1e5] text-[#8a6b3d]'}, manual:{label:'Manual Setup',cls:'bg-[#e9f0ea] text-[#496657]'}, ready:{label:'Model Ready',cls:'bg-[#e9f0ea] text-[#496657]'}, failed:{label:'Failed',cls:'bg-[#f9ebe9] text-[#a44d43]'},
  };
  const s = map[status] || map.idle;
  return <span className={`text-[11px] px-2.5 py-1 rounded-full font-medium ${s.cls}`}>{s.label}</span>;
}

function NumField({ label, value, onChange, min, max, step }: { label:string; value:number; onChange:(v:number)=>void; min:number; max:number; step:number }) {
  return <label className="block"><span className="label">{label}</span><div className="flex items-center gap-3"><input type="range" min={min} max={max} step={step} value={value} onChange={e=>onChange(parseFloat(e.target.value))} /><input type="number" min={min} max={max} step={step} value={value} onChange={e=>onChange(parseFloat(e.target.value)||min)} className="w-24" /></div></label>;
}