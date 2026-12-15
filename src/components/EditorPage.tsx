import { Suspense, useRef, useState, useCallback, useEffect } from 'react';
import { Canvas } from '@react-three/fiber';
import { Environment, ContactShadows, Html, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { useApp } from '../store/useApp';
import RoomShell from './editor/RoomShell';
import FurnitureMesh from './editor/FurnitureMesh';
import { CameraController } from './editor/CameraController';
import { Eye, Move3D, Grid3X3, Sun, Moon, ImageDown, Box, Ruler, Save, Pencil } from 'lucide-react';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { downloadBlob, downloadText, slugify, snap, clamp } from '../utils';

export default function EditorPage() {
  const { getActive, selectedItemId, selectItem, moveItem, setRoom, addFurniture, saveActive, setView, renameProject, setNotice } = useApp();
  const project = getActive();
  const [mode, setMode] = useState<'orbit' | 'first'>('orbit');
  const [showGrid, setShowGrid] = useState(true);
  const [day, setDay] = useState(true);
  const [showMeasure, setShowMeasure] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState('');
  const canvasWrapRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<THREE.Group>(null);
  const dragging = useRef<{ id: string; offset: THREE.Vector3; plane: THREE.Plane } | null>(null);
  const raycaster = useRef(new THREE.Raycaster());
  const pointer = useRef(new THREE.Vector2());
  const cameraRef = useRef<THREE.Camera | null>(null);

  useEffect(() => { setNameDraft(project?.name || ''); }, [project?.id]);

  const onExportPng = useCallback(() => {
    const canvas = canvasWrapRef.current?.querySelector('canvas');
    if (!canvas) return;
    canvas.toBlob((blob) => {
      if (blob) downloadBlob(blob, `${slugify(project?.name || 'roomix')}.png`);
    }, 'image/png');
  }, [project?.name]);

  const onExportGlb = useCallback(() => {
    if (!sceneRef.current) return;
    const exporter = new GLTFExporter();
    exporter.parse(
      sceneRef.current,
      (result) => {
        const blob = new Blob([result as ArrayBuffer], { type: 'model/gltf-binary' });
        downloadBlob(blob, `${slugify(project?.name || 'roomix')}.glb`);
      },
      (err) => { console.error(err); alert('GLB export failed. See console for details.'); },
      { binary: true }
    );
  }, [project?.name]);

  const onExportJson = useCallback(() => {
    if (!project) return;
    downloadText(JSON.stringify(project, null, 2), `${slugify(project.name)}.json`);
  }, [project]);

  const onExportReport = useCallback(() => {
    if (!project) return;
    const r = project.room;
    const lines = [
      `ROOMIX 3D - Room Measurements Report`,
      `===================================`,
      `Project: ${project.name}`,
      `Date: ${new Date().toLocaleString()}`,
      ``,
      `ROOM DIMENSIONS`,
      `  Width:  ${r.width.toFixed(2)} m (${(r.width*100).toFixed(0)} cm)`,
      `  Length: ${r.length.toFixed(2)} m (${(r.length*100).toFixed(0)} cm)`,
      `  Height: ${r.height.toFixed(2)} m (${(r.height*100).toFixed(0)} cm)`,
      `  Floor area: ${(r.width*r.length).toFixed(2)} m²`,
      `  Volume: ${(r.width*r.length*r.height).toFixed(2)} m³`,
      `  Wall color: ${r.wallColor}`,
      `  Floor: ${r.floorType} (${r.floorColor})`,
      ``,
      `FURNITURE (${project.items.length} items)`,
      ...project.items.map((it, i) => `  ${i+1}. ${it.name} - pos(${it.position.x.toFixed(2)}, ${it.position.y.toFixed(2)}, ${it.position.z.toFixed(2)}) rotY(${(it.rotation.y*180/Math.PI).toFixed(0)}°) scale(${it.scale.x.toFixed(2)}) color ${it.color}`),
      ``,
      `MEDIA`,
      `  Uploaded files: ${project.media.length}`,
      `  Reconstruction: ${project.reconstruction.status} - ${project.reconstruction.message}`,
    ];
    downloadText(lines.join('\n'), `${slugify(project.name)}-report.txt`, 'text/plain');
  }, [project]);

  // Global pointer handling for reliable dragging
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (!dragging.current || !cameraRef.current || !canvasWrapRef.current) return;
      const rect = canvasWrapRef.current.getBoundingClientRect();
      pointer.current.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.current.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.current.setFromCamera(pointer.current, cameraRef.current);
      const hit = new THREE.Vector3();
      if (raycaster.current.ray.intersectPlane(dragging.current.plane, hit)) {
        const nx = snap(hit.x - dragging.current.offset.x, 0.05);
        const nz = snap(hit.z - dragging.current.offset.z, 0.05);
        moveItem(dragging.current.id, { x: nx, y: 0, z: nz });
      }
    };
    const onUp = () => { dragging.current = null; };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => { window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerup', onUp); };
  }, [moveItem]);

  if (!project) {
    return (
      <div className="h-full flex items-center justify-center p-8">
        <div className="panel p-10 text-center max-w-md">
          <h2 className="text-xl font-semibold mb-2">No project open</h2>
          <p className="text-[var(--muted)] mb-5">Open a room from My Rooms or create a new one to start editing.</p>
          <div className="flex gap-3 justify-center">
            <button className="btn" onClick={() => setView('rooms')}>My Rooms</button>
            <button className="btn btn-primary" onClick={() => useApp.getState().newProject('My Room')}>Create New Room</button>
          </div>
        </div>
      </div>
    );
  }

  const room = project.room;

  const startDrag = (id: string, point: THREE.Vector3) => {
    const it = project.items.find(i => i.id === id);
    if (!it) return;
    dragging.current = { id, offset: new THREE.Vector3(point.x - it.position.x, 0, point.z - it.position.z), plane: new THREE.Plane(new THREE.Vector3(0, 1, 0), 0) };
  };

  const commitName = async () => {
    const v = nameDraft.trim();
    if (v && v !== project.name) await renameProject(project.id, v);
    setEditingName(false);
  };

  const handleSave = async () => {
    await saveActive();
    setNotice('Project saved locally.');
    setTimeout(() => setNotice(null), 2000);
  };

  return (
    <div className="h-full flex min-h-0">
      <div className="w-72 shrink-0 border-r border-[var(--line)] bg-[var(--bg-2)] overflow-auto p-4 space-y-5">
        <div>
          <div className="flex items-center justify-between mb-2">
            <h3 className="font-semibold text-sm">Project</h3>
            <button className="text-[var(--muted)] hover:text-[var(--text)]" onClick={() => { setEditingName(true); setNameDraft(project.name); }} title="Rename"><Pencil size={13} /></button>
          </div>
          {editingName ? (
            <div className="flex gap-2 mb-3">
              <input value={nameDraft} onChange={e => setNameDraft(e.target.value)} className="w-full" onKeyDown={e => { if (e.key === 'Enter') commitName(); if (e.key === 'Escape') setEditingName(false); }} autoFocus />
              <button className="btn btn-sm btn-primary" onClick={commitName}>OK</button>
            </div>
          ) : (
            <div className="text-sm font-medium mb-3 truncate" title={project.name}>{project.name}</div>
          )}
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold text-sm">Room Dimensions</h3>
            <span className="text-[10px] text-[var(--muted)]">meters</span>
          </div>
          <NumInput label="Width (X)" value={room.width} min={2} max={20} step={0.1} onChange={v => setRoom({ width: v })} />
          <NumInput label="Length (Z)" value={room.length} min={2} max={20} step={0.1} onChange={v => setRoom({ length: v })} />
          <NumInput label="Height (Y)" value={room.height} min={2.2} max={5} step={0.1} onChange={v => setRoom({ height: v })} />
          <div className="text-xs text-[var(--muted)] mt-2 bg-[#151718] rounded p-2 border border-[var(--line)]">
            Area: <span className="text-[var(--text)]">{(room.width * room.length).toFixed(2)} m²</span>
            <span className="mx-2">|</span>
            Volume: <span className="text-[var(--text)]">{(room.width * room.length * room.height).toFixed(2)} m³</span>
          </div>
        </div>

        <div className="border-t border-[var(--line)] pt-4">
          <h3 className="font-semibold text-sm mb-3">View & Tools</h3>
          <div className="grid grid-cols-2 gap-2">
            <button className={`btn btn-sm justify-center ${mode === 'orbit' ? 'btn-primary' : ''}`} onClick={() => setMode('orbit')}><Move3D size={14} /> Orbit</button>
            <button className={`btn btn-sm justify-center ${mode === 'first' ? 'btn-primary' : ''}`} onClick={() => setMode('first')}><Eye size={14} /> Walk</button>
            <button className={`btn btn-sm justify-center ${showGrid ? 'border-[var(--accent)] text-[var(--accent)]' : ''}`} onClick={() => setShowGrid(v => !v)}><Grid3X3 size={14} /> Grid</button>
            <button className={`btn btn-sm justify-center ${showMeasure ? 'border-[var(--accent)] text-[var(--accent)]' : ''}`} onClick={() => setShowMeasure(v => !v)}><Ruler size={14} /> Measure</button>
            <button className={`btn btn-sm justify-center ${day ? 'border-[var(--accent)] text-[var(--accent)]' : ''}`} onClick={() => setDay(true)}><Sun size={14} /> Day</button>
            <button className={`btn btn-sm justify-center ${!day ? 'border-[var(--accent)] text-[var(--accent)]' : ''}`} onClick={() => setDay(false)}><Moon size={14} /> Night</button>
          </div>
          {mode === 'first' && <p className="text-[11px] text-[var(--muted)] mt-2">Click and drag to look. Use W/A/S/D to move, Shift for faster movement.</p>}
        </div>

        <div className="border-t border-[var(--line)] pt-4">
          <h3 className="font-semibold text-sm mb-3">Quick Add</h3>
          <div className="grid grid-cols-2 gap-2">
            {['sofa-3','bed-queen','dining-table','desk','wardrobe','floor-lamp','door','window'].map(id => (
              <button key={id} className="btn btn-sm justify-center text-[11px]" onClick={() => addFurniture(id)}>{id.replace('-', ' ')}</button>
            ))}
          </div>
          <button className="btn btn-sm w-full justify-center mt-2" onClick={() => setView('furniture')}>Open Full Library</button>
        </div>

        <div className="border-t border-[var(--line)] pt-4">
          <h3 className="font-semibold text-sm mb-3">Export</h3>
          <div className="flex flex-col gap-2">
            <button className="btn btn-sm justify-center" onClick={onExportPng}><ImageDown size={14} /> Screenshot (PNG)</button>
            <button className="btn btn-sm justify-center" onClick={onExportGlb}><Box size={14} /> Export GLB</button>
            <button className="btn btn-sm justify-center" onClick={onExportJson}>Export JSON</button>
            <button className="btn btn-sm justify-center" onClick={onExportReport}>Measurements Report</button>
          </div>
        </div>

        <div className="border-t border-[var(--line)] pt-4">
          <button className="btn btn-primary w-full justify-center" onClick={handleSave}><Save size={14} /> Save Project</button>
        </div>
      </div>

      <div className="flex-1 min-w-0 min-h-0 relative" ref={canvasWrapRef}>
        <Canvas shadows camera={{ position: [5, 5, 5], fov: 50 }} onPointerMissed={() => { if (!dragging.current) selectItem(null); }}
          onCreated={({ camera }) => { cameraRef.current = camera; }}>
          <color attach="background" args={[day ? '#1a1e22' : '#0d0f12']} />
          <ambientLight intensity={day ? 0.55 : 0.18} />
          <directionalLight position={[6, 10, 6]} intensity={day ? 1.2 : 0.25} castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048} shadow-camera-far={30} shadow-camera-left={-10} shadow-camera-right={10} shadow-camera-top={10} shadow-camera-bottom={-10} />
          {!day && <pointLight position={[0, room.height - 0.3, 0]} intensity={0.8} color="#ffdca8" distance={12} />}
          {day && <hemisphereLight args={['#dbe9ff', '#8a7a6a', 0.35]} />}

          <Suspense fallback={<Html center><div style={{color:'#c2a46d', fontSize:13}}>Loading 3D...</div></Html>}>
            <group ref={sceneRef}>
              <RoomShell room={room} showGrid={showGrid} />
              {project.items.map(item => (
                <FurnitureMesh
                  key={item.id}
                  item={item}
                  selected={item.id === selectedItemId}
                  onSelect={selectItem}
                  onDragStart={startDrag}
                />
              ))}
              {project.reconstruction.importedModelDataUrl && (
                <ImportedModel url={project.reconstruction.importedModelDataUrl} />
              )}
            </group>

            <ContactShadows position={[0, 0.01, 0]} opacity={0.35} scale={20} blur={2} far={4} />
            <Environment preset={day ? 'apartment' : 'night'} />
          </Suspense>

          <CameraController mode={mode} target={[0, room.height / 3, 0]} />
        </Canvas>

        <div className="absolute top-4 left-4 flex gap-2 pointer-events-none">
          <div className="bg-black/40 backdrop-blur border border-white/10 text-xs px-3 py-2 rounded-lg text-[#e6e2dc]">
            {room.width.toFixed(1)}m × {room.length.toFixed(1)}m × {room.height.toFixed(1)}m
          </div>
          <div className="bg-black/40 backdrop-blur border border-white/10 text-xs px-3 py-2 rounded-lg text-[#cfcac2]">
            {project.items.length} items
          </div>
          {project.reconstruction.importedModelName && <div className="bg-black/40 backdrop-blur border border-white/10 text-xs px-3 py-2 rounded-lg text-[#bfe6cc]">Imported model</div>}
        </div>
        {showMeasure && (
          <div className="absolute bottom-4 left-4 bg-black/55 backdrop-blur border border-white/10 text-xs px-4 py-3 rounded-lg text-[#e6e2dc] space-y-1 pointer-events-none">
            <div className="font-semibold text-[var(--accent)] mb-1">Measurements</div>
            <div>Width: {room.width.toFixed(2)} m ({Math.round(room.width * 100)} cm)</div>
            <div>Length: {room.length.toFixed(2)} m ({Math.round(room.length * 100)} cm)</div>
            <div>Height: {room.height.toFixed(2)} m ({Math.round(room.height * 100)} cm)</div>
            <div>Floor area: {(room.width * room.length).toFixed(2)} m²</div>
            <div>Wall perimeter: {((room.width + room.length) * 2).toFixed(2)} m</div>
          </div>
        )}
        <div className="absolute top-4 right-4 bg-black/35 backdrop-blur border border-white/10 text-[11px] px-3 py-2 rounded-lg text-[#cfcac2] pointer-events-none max-w-[220px]">
          {mode === 'orbit' ? 'Drag to rotate. Scroll to zoom. Click an item to select. Drag items on floor to move.' : 'Drag to look around. W/A/S/D to walk. Shift for faster movement.'}
        </div>
      </div>

      <Inspector />
    </div>
  );
}

function ImportedModel({ url }: { url: string }) {
  const gltf = useGLTF(url);
  return <primitive object={gltf.scene} position={[0, 0, 0]} />;
}

function NumInput({ label, value, min, max, step, onChange }: { label: string; value: number; min: number; max: number; step: number; onChange: (v: number) => void }) {
  return (
    <div className="input-row">
      <label>{label}</label>
      <div className="flex gap-2 items-center">
        <input type="range" min={min} max={max} step={step} value={value} onChange={e => onChange(parseFloat(e.target.value))} className="flex-1 accent-[var(--accent)]" />
        <input type="number" min={min} max={max} step={step} value={value} onChange={e => { const n = parseFloat(e.target.value); if (!Number.isNaN(n)) onChange(clamp(n, min, max)); }} className="w-20" />
      </div>
    </div>
  );
}

function Inspector() {
  const { getActive, selectedItemId, updateItem, removeItem, duplicateItem, setRoom, applyStyle } = useApp();
  const project = getActive();
  if (!project) return null;
  const item = project.items.find(i => i.id === selectedItemId);
  const room = project.room;

  return (
    <div className="w-80 shrink-0 border-l border-[var(--line)] bg-[var(--bg-2)] overflow-auto p-4">
      <h3 className="font-semibold text-sm mb-3">Properties</h3>

      {!item ? (
        <div className="space-y-5">
          <div className="text-sm text-[var(--muted)] bg-[#151718] border border-[var(--line)] rounded-lg p-3">
            Select a furniture item in the 3D view to edit its position, rotation, size, and color.
          </div>

          <div>
            <span className="label">Wall Color</span>
            <div className="flex flex-wrap gap-2 mb-2">
              {['#f2efe9','#e6dfd4','#d7dbe0','#b7c6d6','#a9b8a3','#d8c7b8','#8e8f93','#5f6a72','#2f343a'].map(c => (
                <button key={c} onClick={() => setRoom({ wallColor: c })} className={`w-7 h-7 rounded-full border-2 ${room.wallColor === c ? 'border-[var(--accent)]' : 'border-transparent'}`} style={{ background: c }} title={c} />
              ))}
            </div>
            <input type="color" value={room.wallColor} onChange={e => setRoom({ wallColor: e.target.value })} className="w-full h-9 p-1" />
          </div>

          <div>
            <span className="label">Floor Material</span>
            <div className="space-y-2">
              {([
                {id:'oak',label:'Oak Wood',color:'#caa472'},
                {id:'lightOak',label:'Light Oak',color:'#e2c89a'},
                {id:'walnut',label:'Walnut',color:'#7a5a3a'},
                {id:'tile',label:'Tile',color:'#d9d9d6'},
                {id:'marble',label:'Marble',color:'#eceae6'},
                {id:'carpet',label:'Carpet',color:'#9aa3ad'},
                {id:'concrete',label:'Concrete',color:'#a8adb2'},
              ] as const).map(f => (
                <button key={f.id} onClick={() => setRoom({ floorType: f.id, floorColor: f.color })} className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg border text-sm ${room.floorType === f.id ? 'border-[var(--accent)] bg-[#2a2721]' : 'border-[var(--line)] bg-[#171a1c] hover:bg-[#202427]'}`}>
                  <span className="w-5 h-5 rounded border border-white/10" style={{ background: f.color }} />
                  <span>{f.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="label">Design Style</span>
            <div className="space-y-2">
              {(['original','modern','minimalist','industrial','luxury','scandinavian'] as const).map(s => (
                <button key={s} onClick={() => applyStyle(s)} className={`w-full text-left px-3 py-2 rounded-lg border text-sm capitalize ${project.style === s ? 'border-[var(--accent)] bg-[#2a2721] text-[var(--accent)]' : 'border-[var(--line)] bg-[#171a1c] hover:bg-[#202427]'}`}>
                  {s}
                </button>
              ))}
            </div>
            <p className="text-[11px] text-[var(--muted)] mt-2">Applying a style updates room materials and furniture colors.</p>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="bg-[#151718] border border-[var(--line)] rounded-lg p-3">
            <div className="font-medium">{item.name}</div>
            <div className="text-xs text-[var(--muted)] mt-1 capitalize">{item.category.replace('_',' ')} · {item.material}</div>
          </div>

          <div>
            <span className="label">Position (m)</span>
            <XYZ values={[item.position.x, item.position.y, item.position.z]} step={0.05} onChange={(v) => updateItem(item.id, { position: { x: v[0], y: v[1], z: v[2] } })} />
          </div>
          <div>
            <span className="label">Rotation (degrees)</span>
            <div className="input-row">
              <label>Y Rotation</label>
              <div className="flex gap-2 items-center">
                <input type="range" min={-180} max={180} step={1} value={Math.round(item.rotation.y * 180 / Math.PI)} onChange={e => updateItem(item.id, { rotation: { ...item.rotation, y: parseFloat(e.target.value) * Math.PI / 180 } })} className="flex-1 accent-[var(--accent)]" />
                <input type="number" value={Math.round(item.rotation.y * 180 / Math.PI)} onChange={e => updateItem(item.id, { rotation: { ...item.rotation, y: (parseFloat(e.target.value)||0) * Math.PI / 180 } })} className="w-20" />
              </div>
            </div>
            <div className="flex gap-2">
              <button className="btn btn-sm flex-1 justify-center" onClick={() => updateItem(item.id, { rotation: { ...item.rotation, y: item.rotation.y - Math.PI/2 } })}>-90°</button>
              <button className="btn btn-sm flex-1 justify-center" onClick={() => updateItem(item.id, { rotation: { ...item.rotation, y: item.rotation.y + Math.PI/2 } })}>+90°</button>
            </div>
          </div>
          <div>
            <span className="label">Size (scale)</span>
            <div className="input-row">
              <label>Uniform Scale</label>
              <div className="flex gap-2 items-center">
                <input type="range" min={0.3} max={2.5} step={0.05} value={item.scale.x} onChange={e => { const s = parseFloat(e.target.value); updateItem(item.id, { scale: { x: s, y: s, z: s } }); }} className="flex-1 accent-[var(--accent)]" />
                <input type="number" min={0.3} max={2.5} step={0.05} value={item.scale.x} onChange={e => { const s = clamp(parseFloat(e.target.value)||1,0.3,2.5); updateItem(item.id, { scale: { x: s, y: s, z: s } }); }} className="w-20" />
              </div>
            </div>
          </div>
          <div>
            <span className="label">Color</span>
            <div className="flex gap-2 items-center">
              <input type="color" value={item.color} onChange={e => updateItem(item.id, { color: e.target.value })} className="w-12 h-10 p-1" />
              <input type="text" value={item.color} onChange={e => updateItem(item.id, { color: e.target.value })} className="flex-1" />
            </div>
            <div className="flex flex-wrap gap-2 mt-2">
              {['#d8d2c8','#7c8a9a','#caa57a','#6b5a4a','#4f8a57','#2f343a','#b07a4a','#e6e0d8'].map(c => (
                <button key={c} onClick={() => updateItem(item.id, { color: c })} className="w-6 h-6 rounded-full border border-white/10" style={{ background: c }} />
              ))}
            </div>
          </div>

          <div className="flex gap-2 pt-2 border-t border-[var(--line)]">
            <button className="btn btn-sm flex-1 justify-center" onClick={() => duplicateItem(item.id)}>Duplicate</button>
            <button className="btn btn-sm btn-danger flex-1 justify-center" onClick={() => removeItem(item.id)}>Delete</button>
          </div>
        </div>
      )}
    </div>
  );
}

function XYZ({ values, onChange, step }: { values: [number, number, number]; onChange: (v: [number, number, number]) => void; step: number }) {
  const labels = ['X', 'Y', 'Z'];
  return (
    <div className="grid grid-cols-3 gap-2">
      {labels.map((l, i) => (
        <label key={l} className="block">
          <span className="text-[10px] text-[var(--muted)]">{l}</span>
          <input type="number" step={step} value={Number(values[i].toFixed(3))} onChange={e => { const n = parseFloat(e.target.value); if (!Number.isNaN(n)) { const next = [...values] as [number,number,number]; next[i] = n; onChange(next); } }} className="w-full mt-1" />
        </label>
      ))}
    </div>
  );
}
