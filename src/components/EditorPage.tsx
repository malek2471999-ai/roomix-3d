import { Suspense, useRef, useState, useCallback, useEffect } from 'react';
import { Canvas } from '@react-three/fiber';
import { ContactShadows, Html, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { useApp } from '../store/useApp';
import RoomShell from './editor/RoomShell';
import FurnitureMesh from './editor/FurnitureMesh';
import { CameraController } from './editor/CameraController';
import { Eye, Move3D, Grid3X3, Sun, Moon, ImageDown, Box, Ruler, Save, Armchair, Paintbrush, Lightbulb, Layers3, Undo2, Redo2, X, Plus, RotateCw, Trash2, Copy } from 'lucide-react';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { downloadBlob, downloadText, slugify, snap, clamp } from '../utils';
import { CATALOG, ROOM_FILTERS, matchesRoomFilter, FLOOR_OPTIONS, WALL_COLORS, STYLE_PRESETS } from '../data/catalog';
import type { DesignStyle } from '../types';

type Sheet = 'furniture' | 'walls' | 'floor' | 'lighting' | 'measure' | 'export' | 'view' | null;

export default function EditorPage() {
  const store = useApp();
  const { getActive, selectedItemId, selectItem, moveItem, commitMove, setRoom, addFurniture, saveActive, setView, setNotice, undo, redo, applyStyle, history } = store;
  const project = getActive();
  const [mode, setMode] = useState<'orbit' | 'first'>('orbit');
  const [showGrid, setShowGrid] = useState(true);
  const [day, setDay] = useState(true);
  const [showWalls, setShowWalls] = useState(true);
  const [showMeasure, setShowMeasure] = useState(false);
  const [sheet, setSheet] = useState<Sheet>(null);
  const canvasWrapRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<THREE.Group>(null);
  const cameraRef = useRef<THREE.Camera | null>(null);
  const raycaster = useRef(new THREE.Raycaster());
  const pointer = useRef(new THREE.Vector2());
  const dragging = useRef<{ id: string; offset: THREE.Vector3; plane: THREE.Plane; before: any } | null>(null);

  useEffect(() => {
    if (!project) return;
    const t = setTimeout(() => { saveActive().catch(()=>{}); }, 1200);
    return () => clearTimeout(t);
  }, [project?.updatedAt]); // eslint-disable-line

  const onExportPng = useCallback(() => {
    const canvas = canvasWrapRef.current?.querySelector('canvas');
    if (!canvas) return;
    canvas.toBlob((blob) => { if (blob) downloadBlob(blob, `${slugify(project?.name || 'roomix')}.png`); }, 'image/png');
  }, [project?.name]);

  const onExportGlb = useCallback(() => {
    if (!sceneRef.current) return;
    new GLTFExporter().parse(sceneRef.current,
      (result) => downloadBlob(new Blob([result as ArrayBuffer], { type: 'model/gltf-binary' }), `${slugify(project?.name || 'roomix')}.glb`),
      () => setNotice('GLB export failed.'),
      { binary: true });
  }, [project?.name, setNotice]);

  const onExportJson = useCallback(() => { if (project) downloadText(JSON.stringify(project, null, 2), `${slugify(project.name)}.json`); }, [project]);
  const onExportReport = useCallback(() => {
    if (!project) return;
    const r = project.room;
    const lines = [
      'ROOMIX 3D — Room Measurements Report',
      `Project: ${project.name}`, `Date: ${new Date().toLocaleString()}`, '',
      'ROOM DIMENSIONS',
      `  Width: ${r.width.toFixed(2)} m (${(r.width*100).toFixed(0)} cm)`,
      `  Length: ${r.length.toFixed(2)} m (${(r.length*100).toFixed(0)} cm)`,
      `  Height: ${r.height.toFixed(2)} m (${(r.height*100).toFixed(0)} cm)`,
      `  Floor area: ${(r.width*r.length).toFixed(2)} m²`,
      `  Volume: ${(r.width*r.length*r.height).toFixed(2)} m³`, '',
      `FURNITURE (${project.items.length} items)`,
      ...project.items.map((it, i) => `  ${i+1}. ${it.name} — pos(${it.position.x.toFixed(2)}, ${it.position.y.toFixed(2)}, ${it.position.z.toFixed(2)}) rotY(${(it.rotation.y*180/Math.PI).toFixed(0)}°) scale(${it.scale.x.toFixed(2)})`), '',
      `MEDIA: ${project.media.length} file(s). Reconstruction: ${project.reconstruction.status}`,
    ];
    downloadText(lines.join('\n'), `${slugify(project.name)}-report.txt`, 'text/plain');
  }, [project]);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (!dragging.current || !cameraRef.current || !canvasWrapRef.current) return;
      const rect = canvasWrapRef.current.getBoundingClientRect();
      pointer.current.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.current.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.current.setFromCamera(pointer.current, cameraRef.current);
      const hit = new THREE.Vector3();
      if (raycaster.current.ray.intersectPlane(dragging.current.plane, hit)) {
        moveItem(dragging.current.id, { x: snap(hit.x - dragging.current.offset.x, 0.05), y: 0, z: snap(hit.z - dragging.current.offset.z, 0.05) });
      }
    };
    const onUp = () => {
      if (dragging.current?.before) commitMove(dragging.current.before);
      dragging.current = null;
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => { window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerup', onUp); window.removeEventListener('pointercancel', onUp); };
  }, [moveItem, commitMove]);

  const buzz = (ms=8) => { try { navigator.vibrate?.(ms); } catch {} };

  // Update room from reconstructed geometry when available
  useEffect(() => {
    if (!project) return;
    const recon = project.reconstruction;
    let updated = false;
    
    // Apply reconstructed geometry if available and not verified
    if (recon.geometry && !recon.geometry.verified) {
      const g = recon.geometry;
      const roomPatch = {
        width: g.width > 0 ? g.width : undefined,
        length: g.length > 0 ? g.length : undefined, 
        height: g.height > 0 ? g.height : undefined,
      };
      // Only apply if we have reasonable values
      if (g.width > 0 && g.length > 0 && g.height > 0) {
        get().setRoom(roomPatch);
        updated = true;
      }
    }
    
    // Apply detected elements as room features
    if (recon.elements && recon.elements.length > 0) {
      // Elements are informational; user can manually correct
      setNotice(`${recon.elements.length} architectural element(s) detected from reconstruction. Use manual correction to refine.`);
    }
    
    // Apply detected furniture if reliable
    if (recon.furniture && recon.furniture.length > 0 && recon.geometry?.confidence > 0.5) {
      // Furniture detected with reasonable confidence - add to scene
      const existingIds = new Set(project.items.map(i => i.id));
      for (const fu of recon.furniture) {
        if (!existingIds.has(fu.catalogId)) {
          const cat = CATALOG.find(c => c.id === fu.catalogId);
          if (cat) {
            const item: FurnitureItem = {
              id: newItemId(),
              catalogId: cat.id,
              name: cat.name,
              category: cat.category,
              position: { x: fu.position.x, y: 0, z: fu.position.z },
              rotation: { x: 0, y: fu.rotation.y || 0, z: 0 },
              scale: { x: 1, y: 1, z: 1 },
              color: cat.defaultColor,
              material: cat.material,
            };
            const clamped = clampItemToRoom(item, project.room);
            get().updateActive(proj => ({ ...proj, items: [...proj.items, clamped] }));
          }
        }
      }
    }
    
    // If geometry is verified, clear the notice about reconstruction
    if (recon.geometry && recon.geometry.verified && updated) {
      setNotice('Room dimensions from reconstruction applied. You can now make manual corrections.');
    }
  }, [project?.id, project?.reconstruction]);

  const onExportPng = useCallback(() => {
    const canvas = canvasWrapRef.current?.querySelector('canvas');
    if (!canvas) return;
    canvas.toBlob((blob) => { if (blob) downloadBlob(blob, `${slugify(project?.name || 'roomix')}.png`); }, 'image/png');
  }, [project?.name]);

  const onExportGlb = useCallback(() => {
    if (!sceneRef.current) return;
    new GLTFExporter().parse(sceneRef.current,
      (result) => downloadBlob(new Blob([result as ArrayBuffer], { type: 'model/gltf-binary' }), `${slugify(project?.name || 'roomix')}.glb`),
      () => setNotice('GLB export failed.'),
      { binary: true });
  }, [project?.name, setNotice]);

  const onExportJson = useCallback(() => { if (project) downloadText(JSON.stringify(project, null, 2), `${slugify(project.name)}.json`); }, [project]);
  const onExportReport = useCallback(() => {
    if (!project) return;
    const r = project.room;
    const lines = [
      'ROOMIX 3D — Room Measurements Report',
      `Project: ${project.name}`, `Date: ${new Date().toLocaleString()}`, '',
      'ROOM DIMENSIONS',
      `  Width: ${r.width.toFixed(2)} m (${(r.width*100).toFixed(0)} cm)`,
      `  Length: ${r.length.toFixed(2)} m (${(r.length*100).toFixed(0)} cm)`,
      `  Height: ${r.height.toFixed(2)} m (${(r.height*100).toFixed(0)} cm)`,
      `  Floor area: ${(r.width*r.length).toFixed(2)} m²`,
      `  Volume: ${(r.width*r.length*r.height).toFixed(2)} m³`, '',
      `FURNITURE (${project.items.length} items)`,
      ...project.items.map((it, i) => `  ${i+1}. ${it.name} — pos(${it.position.x.toFixed(2)}, ${it.position.y.toFixed(2)}, ${it.position.z.toFixed(2)}) rotY(${(it.rotation.y*180/Math.PI).toFixed(0)}°) scale(${it.scale.x.toFixed(2)})`), '',
      `MEDIA: ${project.media.length} file(s). Reconstruction: ${project.reconstruction.status}`,
    ];
    downloadText(lines.join('\n'), `${slugify(project.name)}-report.txt`, 'text/plain');
  }, [project]);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (!dragging.current || !cameraRef.current || !canvasWrapRef.current) return;
      const rect = canvasWrapRef.current.getBoundingClientRect();
      pointer.current.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.current.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.current.setFromCamera(pointer.current, cameraRef.current);
      const hit = new THREE.Vector3();
      if (raycaster.current.ray.intersectPlane(dragging.current.plane, hit)) {
        moveItem(dragging.current.id, { x: snap(hit.x - dragging.current.offset.x, 0.05), y: 0, z: snap(hit.z - dragging.current.offset.z, 0.05) });
      }
    };
    const onUp = () => {
      if (dragging.current?.before) commitMove(dragging.current.before);
      dragging.current = null;
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => { window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerup', onUp); window.removeEventListener('pointercancel', onUp); };
  }, [moveItem, commitMove]);

  const buzz = (ms=8) => { try { navigator.vibrate?.(ms); } catch {} };

  if (!project) {
    return (
      <div className="h-full flex items-center justify-center p-6">
        <div className="panel p-8 text-center max-w-md w-full">
          <div className="w-14 h-14 rounded-2xl bg-[#f1e9dd] text-[var(--accent)] flex items-center justify-center mx-auto mb-4"><Box size={26} /></div>
          <h2 className="text-xl font-semibold mb-2">No project open</h2>
          <p className="text-[var(--muted)] mb-6">Open a saved room or create a new one to start designing.</p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <button className="btn justify-center" onClick={() => setView('rooms')}>My Projects</button>
            <button className="btn btn-primary justify-center" onClick={() => useApp.getState().newProject('My Room')}>Create New Room</button>
          </div>
        </div>
      </div>
    );
  }

  const room = project.room;
  const selected = project.items.find(i => i.id === selectedItemId);

  const startDrag = (id: string, point: THREE.Vector3) => {
    const it = project.items.find(i => i.id === id);
    if (!it) return;
    buzz();
    dragging.current = { id, offset: new THREE.Vector3(point.x - it.position.x, 0, point.z - it.position.z), plane: new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), before: JSON.parse(JSON.stringify(project)) };
  };

  const handleSave = async () => { await saveActive(); setNotice('Project saved locally.'); buzz(14); };
  const toolButtons: { id: Sheet; label: string; icon: any }[] = [
    { id: 'furniture', label: 'Furniture', icon: Armchair },
    { id: 'walls', label: 'Walls', icon: Paintbrush },
    { id: 'floor', label: 'Floor', icon: Layers3 },
    { id: 'lighting', label: 'Lighting', icon: Lightbulb },
    { id: 'measure', label: 'Measure', icon: Ruler },
  ];

  return (
    <div className="editor-layout">
      <div className="editor-canvas-wrap" ref={canvasWrapRef}>
        <Canvas shadows camera={{ position: [5, 5, 5], fov: 50 }} dpr={[1, 1.5]} gl={{ antialias: true, powerPreference: 'high-performance', alpha: false }}
          onPointerMissed={() => { if (!dragging.current) selectItem(null); }} onCreated={({ camera }) => { cameraRef.current = camera; }}>
          <color attach="background" args={[day ? '#e7e2da' : '#171a1e']} />
          <ambientLight intensity={day ? 0.75 : 0.22} />
          <directionalLight position={[6, 10, 6]} intensity={day ? 1.1 : 0.2} castShadow shadow-mapSize-width={1024} shadow-mapSize-height={1024} shadow-camera-far={30} shadow-camera-left={-10} shadow-camera-right={10} shadow-camera-top={10} shadow-camera-bottom={-10} />
          {!day && <pointLight position={[0, room.height - 0.3, 0]} intensity={0.9} color="#ffdca8" distance={12} />}
          {day && <hemisphereLight args={['#dbe9ff', '#8a7a6a', 0.3]} />}

          <Suspense fallback={<Html center><div className="text-[var(--accent)] text-[13px]">Loading 3D…</div></Html>}>
            <group ref={sceneRef}>
              <RoomShell room={room} showGrid={showGrid} showWalls={showWalls} />
              {project.items.map(item => (
                <FurnitureMesh key={item.id} item={item} selected={item.id === selectedItemId} onSelect={selectItem} onDragStart={startDrag} />
              ))}
              {project.reconstruction.geometry && !project.reconstruction.geometry.verified && <ReconstructedRoom geometry={project.reconstruction.geometry} />}
              {project.reconstruction.importedModelDataUrl && <ImportedModel url={project.reconstruction.importedModelDataUrl} />}
              {project.reconstruction.elements && project.reconstruction.elements.length > 0 && <DetectedElements elements={project.reconstruction.elements} />}
              {project.reconstruction.furniture && project.reconstruction.furniture.length > 0 && <DetectedFurniture items={project.reconstruction.furniture} />}
            </group>
            <ContactShadows position={[0, 0.01, 0]} opacity={0.22} scale={16} blur={2} far={4} />
          </Suspense>
          <CameraController mode={mode} target={[0, room.height / 3, 0]} />
        </Canvas>

        <div className="editor-top-actions">
          <div className="flex items-center gap-2 flex-wrap">
            <div className="floating-pill">
              <button className={`btn btn-sm ${mode==='orbit'?'active':''}`} onClick={() => setMode('orbit')} title="Orbit camera"><Move3D size={16} /> <span className="hidden sm:inline">Orbit</span></button>
              <button className={`btn btn-sm ${mode==='first'?'active':''}`} onClick={() => setMode('first')} title="Walk inside"><Eye size={16} /> <span className="hidden sm:inline">Walk</span></button>
            </div>
            <div className="floating-pill">
              <button className={`btn btn-sm ${showWalls?'active':''}`} onClick={() => { setShowWalls(v=>!v); buzz(); }} title="Show/hide walls"><Layers3 size={16} /></button>
              <button className={`btn btn-sm ${showGrid?'active':''}`} onClick={() => setShowGrid(v=>!v)} title="Grid"><Grid3X3 size={16} /></button>
              <button className={`btn btn-sm ${day?'active':''}`} onClick={() => setDay(true)} title="Day"><Sun size={16} /></button>
              <button className={`btn btn-sm ${!day?'active':''}`} onClick={() => setDay(false)} title="Night"><Moon size={16} /></button>
            </div>
          </div>
          <div className="floating-pill">
            <button className="btn btn-sm" disabled={!history.past.length} onClick={undo} title="Undo"><Undo2 size={16} /></button>
            <button className="btn btn-sm" disabled={!history.future.length} onClick={redo} title="Redo"><Redo2 size={16} /></button>
            <button className="btn btn-sm" onClick={() => { setShowMeasure(v=>!v)} title="Measure"><Ruler size={16} /></button>
            <button className="btn btn-sm" onClick={handleSave} title="Save"><Save size={16} /></button>
          </div>
        </div>

        <div className="absolute bottom-3 left-3 flex items-center gap-2 flex-wrap pointer-events-none">
          <div className="floating-pill !bg-[#fbf9f6]/92 text-[11px] px-3 py-2 text-[#6b6258]">{room.width.toFixed(1)} × {room.length.toFixed(1)} × {room.height.toFixed(1)} m</div>
          <div className="floating-pill !bg-[#fbf9f6]/92 text-[11px] px-3 py-2 text-[#6b6258]">{project.items.length} items</div>
          {project.reconstruction.importedModelName && <div className="floating-pill !bg-[#fbf9f6]/92 text-[11px] px-3 py-2 text-[#496657]">Imported: {project.reconstruction.importedModelName}</div>}
          {project.reconstruction.geometry && !project.reconstruction.geometry.verified && <div className="floating-pill !bg-[#fbf9f6]/92 text-[11px] px-3 py-2 text-[#b45449]">Estimated: {project.reconstruction.geometry.width.toFixed(1)}×{project.reconstruction.geometry.length.toFixed(1)}×{project.reconstruction.geometry.height.toFixed(1)} m</div>}
        </div>

        {showMeasure && (
          <div className="floating-pill !bg-[#fbf9f6]/95 absolute bottom-14 left-3 z-10 text-[11px] leading-relaxed px-3 py-2 text-[#5f666d] max-w-[230px] flex-col items-start">
            <div className="font-semibold text-[var(--accent)] mb-1">Measurements</div>
            <div>Width {room.width.toFixed(2)} m · Length {room.length.toFixed(2)} m</div>
            <div>Height {room.height.toFixed(2)} m · Area {(room.width*room.length).toFixed(2)} m²</div>
            {selected && <div className="mt-1 pt-1 border-t border-[var(--line)] w-full">Selected: {selected.name} at ({selected.position.x.toFixed(2)}, {selected.position.z.toFixed(2)})</div>}
          </div>
        )}

        <div className="absolute top-16 left-3 z-10 max-w-[210px] text-[10px] leading-relaxed text-[#6b6258] bg-[#fbf9f6]/80 border border-[var(--line)] rounded-xl px-3 py-2 pointer-events-none">
          {mode==='orbit' ? 'One finger rotates · Two fingers zoom · Drag furniture to move.' : 'Drag to look · W/A/S/D to walk · Shift for faster.'}
        </div>

        {selected && <SelectionCard item={selected} onClose={() => selectItem(null)} />}
      </div>

      <div className="editor-bottom-bar">
        <div className="tool-strip">
          {toolButtons.map(t => {
            const Icon = t.icon;
            return <button key={t.id} className={`tool-btn ${sheet===t.id?'active':''}`} onClick={() => { setSheet(t.id); buzz(); }}><Icon size={19} /><span>{t.label}</span></button>;
          })}
          <button className={`tool-btn ${sheet==='export'?'active':''}`} onClick={() => setSheet('export')}<ImageDown size={19} /><span>Export</span></button>
          <button className="tool-btn primary" onClick={() => setView('furniture')}><Plus size={19} /><span>Add More</span></button>
        </div>
      </div>

      {sheet && (
        <div className="sheet-overlay" onClick={(e)=>{ if(e.target===e.currentTarget) setSheet(null); }}>
          <div className="sheet">
            <div className="sheet-handle" />
            <div className="sheet-header">
              <div className="font-semibold">{sheet==='furniture'?'Furniture':sheet==='walls'?'Walls':sheet==='floor'?'Floor':sheet==='lighting'?'Lighting':sheet==='measure'?'Measure & Dimensions':sheet==='export'?'Export':'Tool'}</div>
              <button className="btn btn-ghost btn-icon" onClick={()=>setSheet(null)}><X size={18} /></button>
            </div>
            <div className="sheet-body">
              {sheet==='furniture' && <FurnitureSheet onAdd={(id)=>{ addFurniture(id); setSheet(null); setNotice('Item added to room.'); }} categories={ROOM_FILTERS} />}
              {sheet==='walls' && <WallsSheet room={room} setRoom={setRoom} />}
              {sheet==='floor' && <FloorSheet room={room} setRoom={setRoom} />}
              {sheet==='lighting' && <LightingSheet day={day} setDay={setDay} style={project.style} applyStyle={(s)=>applyStyle(s)} />}
              {sheet==='measure' && <MeasureSheet room={room} setRoom={setRoom} />}
              {sheet==='export' && <ExportSheet png={onExportPng} glb={onExportGlb} json={onExportJson} report={onExportReport} />}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function ImportedModel({ url }: { url: string }) { const gltf = useGLTF(url); return <primitive object={gltf.scene} position={[0,0,0]} />; }

function DetectedElements({ elements }: { elements: any[] }) {
  return (
    <div className="absolute top-8 left-3 right-3 z-10 max-w-md p-4 bg-[#fbf9f6]/90 border border-[#e6d9c5] rounded-xl text-[11px] leading-relaxed">
      <div className="font-semibold text-[var(--accent)] mb-2">Detected Architectural Elements</div>
      {elements.map((el, i) => (
        <div key={i} className="mb-2">
          <div className="font-medium">{el.type}</div>
          <div>Pos: ({el.position.x.toFixed(1)}, {el.position.z.toFixed(1)}) m</div>
          <div>Dim: {el.dimensions.width.toFixed(1)}×{el.dimensions.height.toFixed(1)}×{el.dimensions.depth.toFixed(1)} m</div>
          <div className="text-[var(--muted)] small">Confidence: {(el.confidence*100).toFixed(0)}%</div>
        </div>
      ))}
    </div>
  );
}

function DetectedFurniture({ items }: { items: any[] }) {
  return (
    <div className="absolute top-8 left-3 right-3 z-10 max-w-md p-4 bg-[#fbf9f6]/90 border border-[#a38c2e] rounded-xl text-[11px] leading-relaxed">
      <div className="font-semibold text-[var(--accent)] mb-2">Detected Furniture</div>
      {items.map((fu, i) => (
        <div key={i} className="mb-2">
          <div className="text-[var(--muted)]">pos: ({fu.position.x.toFixed(1)}, {fu.position.z.toFixed(1)}) m</div>
          <div className="text-[var(--muted)]">rotY: {(fu.rotation.y*180/Math.PI).toFixed(0)}°</div>
          <div className="text-[var(--muted)]">conf: {(fu.confidence*100).toFixed(0)}%</div>
        </div>
      ))}
    </div>
  );
}

function ReconstructedRoom({ geometry }: { geometry: EstimatedRoomGeometry }) {
  const { width, length, height } = geometry;
  const confidenceColor = geometry.confidence > 0.8 ? 'var(--accent)' : geometry.confidence > 0.5 ? 'var(--muted)' : 'var(--danger)';
  return (
    <group position={[0, 0, 0]} rotation={[-Math.PI/2, 0, 0]}>
      <boxGeometry width={width} height={height} depth={length} />
      <meshStandardMaterial color="#ffe8e1" opacity={0.3} transparent={true} depthWrite={false} />
      {/* Floor outline */}
      <boxGeometry width={width} depth={length} thickness={0.1} />
      <meshStandardMaterial color="#8b7a6a" opacity={0.5} />
    </group>
  );
}

function SelectionCard({ item, onClose }: { item: any; onClose: ()=>void }) {
  const { updateItem, removeItem, duplicateItem } = useApp();
  const rot = Math.round(item.rotation.y * 180 / Math.PI);
  return (
    <div className="selection-card">
      <div className="flex items-center justify-between gap-3 mb-3">
        <div className="min-w-0"><div className="font-semibold text-[14px] truncate">{item.name}</div><div className="text-[11px] text-[var(--muted)] capitalize">{item.category.replace('_',' ')} · {item.material}</div></div>
        <button className="btn btn-ghost btn-icon" onClick={onClose}><X size={17} /></button>
      </div>
      <div className="grid grid-cols-2 gap-3 text-[11px] mb-3">
        <div><span className="text-[var(--muted)]">Position</span><div className="font-medium">{item.position.x.toFixed(2)}, {item.position.z.toFixed(2)} m</div></div>
        <div><span className="text-[var(--muted)]">Rotation</span><div className="font-medium">{rot}°</div></div>
      </div>
      <div className="grid grid-cols-2 gap-2 mb-3">
        <button className="btn btn-sm justify-center" onClick={() => updateItem(item.id, { rotation: { ...item.rotation, y: item.rotation.y - Math.PI/12 } })}><RotateCw size={14} className="rotate-180" /> -15°</button>
        <button className="btn btn-sm justify-center" onClick={() => updateItem(item.id, { rotation: { ...item.rotation, y: item.rotation.y + Math.PI/12 } })}><RotateCw size={14} /> +15°</button>
      </div>
      <div className="mb-3">
        <div className="flex justify-between text-[11px] text-[var(--muted)] mb-1"><span>Size</span><span>{item.scale.x.toFixed(2)}×</span></div>
        <input type="range" min={0.3} max={2.5} step={0.05} value={item.scale.x} onChange={e=>{ const s=parseFloat(e.target.value); updateItem(item.id,{scale:{x:s,y:s,z:s}}); }} />
      </div>
      <div className="flex gap-2">
        <button className="btn btn-sm flex-1 justify-center" onClick={()=>duplicateItem(item.id)}><Copy size={14} /> Duplicate</button>
        <button className="btn btn-sm btn-danger flex-1 justify-center" onClick={()=>{ removeItem(item.id); onClose(); }}><Trash2 size={14} /> Delete</button>
      </div>
    </div>
  );
}

function FurnitureSheet({ onAdd, categories }: { onAdd:(id:string)=>void; categories:any[] }) {
  const [roomFilter, setRoomFilter] = useState('all');
  const [q, setQ] = useState('');
  const items = CATALOG.filter((i)=>matchesRoomFilter(i, roomFilter)&&(q.trim()===''||(i.name+' '+i.tags.join(' ')).toLowerCase().includes(q.toLowerCase())));
  return (
    <div>
      <input value={q} onChange={e=>setQ(e.target.value)} placeholder="Search furniture…" className="mb-3" />
      <div className="flex gap-2 overflow-x-auto hide-scrollbar pb-2 mb-3">
        {categories.map(c=><button key={c.id} className={`btn btn-sm ${roomFilter===c.id?'btn-primary':''}`} onClick={()=>setRoomFilter(c.id)}>{c.label}</button>)}
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {items.map((i:any)=>(
          <button key={i.id} onClick={()=>onAdd(i.id)} className="panel-soft p-3 text-left active:scale-[0.98] transition-transform">
            <div className="h-16 rounded-xl bg-[#efe9e1] mb-2 flex items-center justify-center text-[11px] text-[#8a7a66]" style={{color:i.defaultColor}}><Armchair size={24} /></div>
            <div className="text-[12px] font-semibold truncate">{i.name}</div>
            <div className="text-[10px] text-[var(--muted)]">{i.defaultSize.x.toFixed(1)}×{i.defaultSize.z.toFixed(1)}m</div>
          </button>
        ))}
      </div>
    </div>
  );
}

function WallsSheet({ room, setRoom }: { room:any; setRoom:(p:any)=>void }) {
  return (
    <div className="space-y-5">
      <div><span className="label">Wall Color</span><div className="flex flex-wrap gap-2">{WALL_COLORS.map(c=><button key={c} onClick={()=>setRoom({wallColor:c})} className={`w-9 h-9 rounded-full border-2 ${room.wallColor===c?'border-[var(--accent)]':'border-transparent'}`} style={{background:c}} />)}</div></div>
      <div><span className="label">Custom color</span><input type="color" value={room.wallColor} onChange={e=>setRoom({wallColor:e.target.value})} className="h-11 p-1" /></div>
      <div><span className="label">Wall Finish</span><div className="seg">{['paint','plaster','brick'].map(f=><button key={f} className={room.wallFinish===f?'active':''} onClick={()=>setRoom({wallFinish:f as any})}>{f}</button>)}</div></div>
      <div><span className="label">Ceiling Color</span><input type="color" value={room.ceilingColor} onChange={e=>setRoom({ceilingColor:e.target.value})} className="h-11 p-1" /></div>
    </div>
  );
}

function FloorSheet({ room, setRoom }: { room:any; setRoom:(p:any)=>void }) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
      {FLOOR_OPTIONS.map(f=><button key={f.id} onClick={()=>setRoom({floorType:f.id,floorColor:f.color})} className={`panel-soft p-3 flex items-center gap-3 text-left ${room.floorType===f.id?'border-[var(--accent)]':''}`}><span className="w-8 h-8 rounded-lg border border-[var(--line)]" style={{background:f.color}} /><span className="text-[13px] font-medium">{f.label}</span></button>)}
    </div>
  );
}

function LightingSheet({ day, setDay, style, applyStyle }: { day:boolean; setDay:(v:boolean)=>void; style:DesignStyle; applyStyle:(s:DesignStyle)=>void }) {
  return (
    <div className="space-y-6">
      <div><span className="label">Time of Day</span><div className="seg"><button className={day?'active':''} onClick={()=>setDay(true)}><Sun size={15} className="inline mr-1" /> Day</button><button className={!day?'active':''} onClick={()=>setDay(false)}><Moon size={15} className="inline mr-1" /> Night</button></div></div>
      <div>
        <span className="label">Design Style</span>
        <div className="grid grid-cols-2 gap-2">
          {(Object.keys(STYLE_PRESETS) as DesignStyle[]).map(s=><button key={s} onClick={()=>applyStyle(s)} className={`btn btn-sm justify-center capitalize ${style===s?'btn-primary':''}`}>{s}</button>)}
        </div>
        <p className="text-[11px] text-[var(--muted)] mt-2">Styles update wall/floor materials and furniture tones. Your original layout is preserved.</p>
      </div>
    </div>
  );
}

function MeasureSheet({ room, setRoom }: { room:any; setRoom:(p:any)=>void }) {
  const fields: {key:string; label:string; min:number; max:number}[] = [
    {key:'width',label:'Width (m)',min:2,max:20}, {key:'length',label:'Length (m)',min:2,max:20}, {key:'height',label:'Height (m)',min:2.2,max:5},
  ];
  return (
    <div>
      <div className="grid grid-cols-3 gap-3 mb-5">
        <div className="stat"><div className="k">Area</div><div className="v">{(room.width*room.length).toFixed(1)} m²</div></div>
        <div className="stat"><div className="k">Volume</div><div className="v">{(room.width*room.length*room.height).toFixed(1)} m³</div></div>
        <div className="stat"><div className="k">Perimeter</div><div className="v">{((room.width+room.length)*2).toFixed(1)} m</div></div>
      </div>
      <div className="space-y-4">
        {fields.map(f=><label key={f.key} className="block"><span className="label">{f.label}</span><div className="flex items-center gap-3"><input type="range" min={f.min} max={f.max} step={0.1} value={room[f.key]} onChange={e=>setRoom({[f.key]:parseFloat(e.target.value)})} /><input type="number" min={f.min} max={f.max} step={0.1} value={room[f.key]} onChange={e=>setRoom({[f.key]:clamp(parseFloat(e.target.value)||f.min,f.min,f.max)})} className="w-24" /></div></label>)}
      </div>
    </div>
  );
}

function ExportSheet({ png, glb, json, report }: { png:()=>void; glb:()=>void; json:()=>void; report:()=>void }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <button className="btn justify-center" onClick={png}><ImageDown size={16}/> Screenshot (PNG)</button>
      <button className="btn justify-center" onClick={glb}><Box size={16}/> 3D Model (GLB)</button>
      <button className="btn justify-center" onClick={json}>Project JSON</button>
      <button className="btn justify-center" onClick={report}><Ruler size={16}/> Measurements Report</button>
    </div>
  );
}