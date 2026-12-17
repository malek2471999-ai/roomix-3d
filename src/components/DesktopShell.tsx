import { useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import {
  LayoutDashboard, FolderOpen, ScanLine, PencilRuler, Armchair, Settings,
  Undo2, Redo2, Save, Bell, Minus, Square, X, Search, Plus, Trash2, Copy,
  Eye, EyeOff, Lock, Unlock, RotateCw, Maximize2, Ruler, Layers,
  ShieldCheck, Monitor, HardDrive, Cpu, ExternalLink,
  ChevronRight, Clock, SlidersHorizontal, Box,
} from 'lucide-react';
import { useApp } from '../store/useApp';
import { CATALOG } from '../data/catalog';
import type { FurnitureItem, ViewMode } from '../types';

interface DesktopShellProps {
  children: ReactNode;
}

type NavItem = { id: ViewMode; label: string; icon: typeof Box };

const navItems: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'rooms', label: 'Projects', icon: FolderOpen },
  { id: 'scan', label: 'Scan', icon: ScanLine },
  { id: 'editor', label: '3D Editor', icon: PencilRuler },
  { id: 'furniture', label: 'Library', icon: Armchair },
  { id: 'settings', label: 'Settings', icon: Settings },
];

const viewTitles: Record<ViewMode, string> = {
  dashboard: 'Overview',
  rooms: 'Projects',
  scan: 'Room Scan',
  editor: '3D Editor',
  furniture: 'Furniture Library',
  settings: 'Settings',
};

const MATERIALS = [
  { name: 'Walnut', color: '#5c4033', material: 'wood' as const },
  { name: 'Oak', color: '#9c7c58', material: 'wood' as const },
  { name: 'Charcoal', color: '#2f3238', material: 'fabric' as const },
  { name: 'Marble', color: '#d8dce3', material: 'stone' as const },
  { name: 'Brass', color: '#c9a25e', material: 'metal' as const },
  { name: 'Cobalt', color: '#3b82f6', material: 'fabric' as const },
  { name: 'Glass', color: '#262b33', material: 'glass' as const },
  { name: 'Concrete', color: '#6b707a', material: 'stone' as const },
];

function electronCall(name: 'minimizeWindow' | 'maximizeWindow' | 'closeWindow') {
  const api = (window as any).electron;
  if (api && typeof api[name] === 'function') {
    Promise.resolve(api[name]()).catch(() => undefined);
  }
}

export default function DesktopShell({ children }: DesktopShellProps) {
  const { view, setView, getActive, saveActive, undo, redo, history, notice, error } = useApp();
  const active = getActive();
  const [clock, setClock] = useState(() => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
  const [systemInfo, setSystemInfo] = useState<string>('Desktop');

  useEffect(() => {
    const timer = window.setInterval(() => setClock(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const api = (window as any).electron;
    if (!api?.getSystemInfo) return;
    Promise.resolve(api.getSystemInfo())
      .then((info: any) => setSystemInfo(String(info?.platform || 'Desktop').toUpperCase()))
      .catch(() => undefined);
  }, []);

  const go = (id: ViewMode) => {
    if (id === 'editor' && !active) {
      setView('rooms');
      return;
    }
    setView(id);
  };

  return (
    <div className="desktop-app">
      <header className="desktop-titlebar">
        <div className="window-controls">
          <button className="traffic close" onClick={() => electronCall('closeWindow')} aria-label="Close window"><X size={10} /></button>
          <button className="traffic minimize" onClick={() => electronCall('minimizeWindow')} aria-label="Minimize window"><Minus size={10} /></button>
          <button className="traffic maximize" onClick={() => electronCall('maximizeWindow')} aria-label="Maximize window"><Square size={9} /></button>
        </div>
        <div className="titlebar-title">
          <Box size={13} /> <span>ROOMIX 3D</span><span className="titlebar-sep">—</span>
          <span className="titlebar-project">{active ? active.name : viewTitles[view]}</span>
        </div>
        <div className="titlebar-status">
          <span className="status-dot" /> {systemInfo}
          <span className="titlebar-clock">{clock}</span>
        </div>
      </header>

      <div className="desktop-body">
        <aside className="desktop-nav">
          <button className="brand" onClick={() => go('dashboard')}>
            <div className="brand-mark"><Box size={20} /></div>
            <div><div className="brand-name">ROOMIX <span>3D</span></div><div className="brand-sub">Studio Workspace</div></div>
          </button>

          <div className="nav-section-label">Workspace</div>
          <nav className="nav-list">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <button key={item.id} className={`nav-item ${view === item.id ? 'active' : ''}`} onClick={() => go(item.id)}>
                  <Icon size={17} /><span>{item.label}</span>
                  {view === item.id && <ChevronRight size={14} className="nav-chevron" />}
                </button>
              );
            })}
          </nav>

          <div className="nav-project">
            <div className="nav-section-label">Current project</div>
            {active ? (
              <>
                <div className="nav-project-name" title={active.name}>{active.name}</div>
                <div className="nav-project-meta">{active.room.width.toFixed(1)} × {active.room.length.toFixed(1)} × {active.room.height.toFixed(1)} m</div>
                <button className="nav-save" onClick={() => saveActive()}><Save size={14} /> Save project</button>
              </>
            ) : (
              <div className="nav-empty">No project open.<br />Create one from Projects.</div>
            )}
          </div>

          <div className="nav-footer">
            <div className="flex items-center gap-2"><ShieldCheck size={14} /><span>Local-first & private</span></div>
            <div className="flex items-center gap-2"><Monitor size={14} /><span>Optimized for desktop</span></div>
          </div>
        </aside>

        <main className="desktop-workspace">
          <div className="desktop-toolbar">
            <div className="toolbar-left">
              <span className="toolbar-kicker">ROOMIX / {viewTitles[view]}</span>
              <span className="toolbar-title">{active && view === 'editor' ? active.name : viewTitles[view]}</span>
            </div>
            <div className="toolbar-right">
              {(error || notice) && <span className={`toolbar-badge ${error ? 'error' : 'success'}`}><Bell size={13} /> {error ? 'Attention' : 'Saved'}</span>}
              <button className="icon-button" title="Undo" disabled={!history.past.length} onClick={undo}><Undo2 size={16} /></button>
              <button className="icon-button" title="Redo" disabled={!history.future.length} onClick={redo}><Redo2 size={16} /></button>
              <span className="toolbar-divider" />
              <button className="icon-button" title="Save project" disabled={!active} onClick={() => saveActive()}><Save size={16} /></button>
              <button className="primary-button" onClick={() => go('editor')}><PencilRuler size={15} /> Open Editor</button>
            </div>
          </div>
          <div className="desktop-content">{children}</div>
        </main>

        {view === 'editor' && active && <InspectorPanel />}
      </div>
    </div>
  );
}

function InspectorPanel() {
  const { getActive, selectedItemId, selectItem, updateItem, removeItem, duplicateItem, addFurniture, setNotice } = useApp();
  const project = getActive();
  const [query, setQuery] = useState('');
  const [hidden, setHidden] = useState<Record<string, boolean>>({});
  const [locked, setLocked] = useState<Record<string, boolean>>({});

  const items = project?.items || [];
  const selected = items.find((item) => item.id === selectedItemId) || null;
  const filtered = useMemo(
    () => items.filter((item) => item.name.toLowerCase().includes(query.toLowerCase())),
    [items, query],
  );

  const setColor = (item: FurnitureItem, color: string, material: FurnitureItem['material']) => {
    updateItem(item.id, { color, material });
    setNotice(`${item.name} updated.`);
  };

  return (
    <aside className="desktop-inspector">
      <div className="inspector-tabs">
        <button className="active"><SlidersHorizontal size={14} /> Inspector</button>
        <button><Layers size={14} /> Scene</button>
      </div>

      <section className="inspector-section">
        <div className="inspector-heading"><span>Objects</span><span className="count">{items.length}</span></div>
        <label className="inspector-search">
          <Search size={14} />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search objects" />
        </label>
        <div className="object-list">
          {filtered.length === 0 && <div className="inspector-empty">No objects found.</div>}
          {filtered.map((item) => (
            <div key={item.id} className={`object-row ${selectedItemId === item.id ? 'active' : ''} ${hidden[item.id] ? 'hidden-object' : ''}`} onClick={() => selectItem(item.id)}>
              <span className="object-swatch" style={{ background: item.color }} />
              <span className="object-name">{item.name}</span>
              <button className="row-icon" title={hidden[item.id] ? 'Show' : 'Hide'} onClick={(e) => { e.stopPropagation(); setHidden((h) => ({ ...h, [item.id]: !h[item.id] })); }}>
                {hidden[item.id] ? <EyeOff size={13} /> : <Eye size={13} />}
              </button>
              <button className="row-icon" title={locked[item.id] ? 'Unlock' : 'Lock'} onClick={(e) => { e.stopPropagation(); setLocked((l) => ({ ...l, [item.id]: !l[item.id] })); }}>
                {locked[item.id] ? <Lock size={13} /> : <Unlock size={13} />}
              </button>
            </div>
          ))}
        </div>
      </section>

      <section className="inspector-section">
        <div className="inspector-heading"><span>Properties</span>{selected && <span className="count">{selected.category}</span>}</div>
        {!selected ? (
          <div className="inspector-empty">Select an object in the scene or list to edit its properties.</div>
        ) : (
          <div className="property-grid">
            <label className="field-label">Position (m)</label>
            <div className="vector-row">
              {(['x', 'y', 'z'] as const).map((axis) => (
                <label key={axis} className="vector-field">
                  <span>{axis.toUpperCase()}</span>
                  <input type="number" step="0.1" value={selected.position[axis]} disabled={locked[selected.id]}
                    onChange={(e) => updateItem(selected.id, { position: { ...selected.position, [axis]: Number(e.target.value) } })} />
                </label>
              ))}
            </div>
            <label className="field-label">Rotation Y (deg)</label>
            <div className="slider-row">
              <RotateCw size={14} />
              <input type="range" min={-180} max={180} value={Math.round(selected.rotation.y * 180 / Math.PI)} disabled={locked[selected.id]}
                onChange={(e) => updateItem(selected.id, { rotation: { ...selected.rotation, y: Number(e.target.value) * Math.PI / 180 } })} />
              <span className="slider-value">{Math.round(selected.rotation.y * 180 / Math.PI)}°</span>
            </div>
            <label className="field-label">Scale</label>
            <div className="slider-row">
              <Maximize2 size={14} />
              <input type="range" min={0.4} max={2.5} step={0.05} value={selected.scale.x} disabled={locked[selected.id]}
                onChange={(e) => {
                  const scale = Number(e.target.value);
                  updateItem(selected.id, { scale: { x: scale, y: scale, z: scale } });
                }} />
              <span className="slider-value">{selected.scale.x.toFixed(2)}×</span>
            </div>
            <div className="property-actions">
              <button onClick={() => duplicateItem(selected.id)}><Copy size={13} /> Duplicate</button>
              <button className="danger" onClick={() => removeItem(selected.id)}><Trash2 size={13} /> Delete</button>
            </div>
          </div>
        )}
      </section>

      <section className="inspector-section">
        <div className="inspector-heading"><span>Materials</span><span className="count">Palette</span></div>
        <div className="material-grid">
          {MATERIALS.map((mat) => (
            <button key={mat.name} className="material-swatch" title={`${mat.name} (${mat.material})`} style={{ background: mat.color }}
              disabled={!selected || locked[selected?.id || '']}
              onClick={() => selected && setColor(selected, mat.color, mat.material)} />
          ))}
        </div>
      </section>

      <section className="inspector-section">
        <div className="inspector-heading"><span>Quick add</span><span className="count">Catalog</span></div>
        <div className="quick-add">
          {CATALOG.slice(0, 6).map((cat) => (
            <button key={cat.id} onClick={() => addFurniture(cat.id)} title={`Add ${cat.name}`}>
              <Plus size={12} /><span>{cat.name}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="inspector-section inspector-meta">
        <div><Ruler size={13} /> {project ? `${project.items.length} items · ${project.media.length} media` : 'No project'}</div>
        <div><Clock size={13} /> {project ? new Date(project.updatedAt).toLocaleTimeString() : '—'}</div>
        <div><Cpu size={13} /> GPU accelerated 3D</div>
        <div><HardDrive size={13} /> Saved locally</div>
        <div><ExternalLink size={13} /> Export PNG · GLB · JSON</div>
      </section>
    </aside>
  );
}
