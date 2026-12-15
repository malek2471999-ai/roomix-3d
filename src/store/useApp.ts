import { create } from 'zustand';
import type { Project, FurnitureItem, ViewMode, ReconstructionState, MediaAsset, DesignStyle, RoomConfig } from '../types';
import { createProject, cloneProject, clampItemToRoom, getCatalogItem, newItemId } from '../utils';
import { saveProject, loadProject, deleteProject, listProjects } from '../storage/db';
import { STYLE_PRESETS, FLOOR_OPTIONS } from '../data/catalog';

interface AppState {
  view: ViewMode;
  projects: Project[];
  activeProjectId: string | null;
  selectedItemId: string | null;
  loading: boolean;
  error: string | null;
  notice: string | null;
  // navigation
  setView: (v: ViewMode) => void;
  setNotice: (n: string | null) => void;
  setError: (e: string | null) => void;
  // projects
  refreshProjects: () => Promise<void>;
  newProject: (name?: string) => Promise<Project>;
  openProject: (id: string) => Promise<void>;
  closeProject: () => void;
  saveActive: () => Promise<void>;
  renameProject: (id: string, name: string) => Promise<void>;
  duplicateProject: (id: string) => Promise<void>;
  removeProject: (id: string) => Promise<void>;
  updateActive: (mut: (p: Project) => Project) => void;
  // editor
  selectItem: (id: string | null) => void;
  addFurniture: (catalogId: string) => void;
  updateItem: (id: string, patch: Partial<FurnitureItem>) => void;
  moveItem: (id: string, pos: { x: number; y: number; z: number }) => void;
  removeItem: (id: string) => void;
  duplicateItem: (id: string) => void;
  setRoom: (patch: Partial<RoomConfig>) => void;
  applyStyle: (style: DesignStyle) => void;
  // media / reconstruction
  addMedia: (assets: MediaAsset[]) => void;
  removeMedia: (id: string) => void;
  setReconstruction: (patch: Partial<ReconstructionState>) => void;
  importReconstructedModel: (name: string, dataUrl: string) => void;
  // export helpers
  getActive: () => Project | null;
}

export const useApp = create<AppState>((set, get) => ({
  view: 'dashboard',
  projects: [],
  activeProjectId: null,
  selectedItemId: null,
  loading: false,
  error: null,
  notice: null,

  setView: (v) => set({ view: v, error: null }),
  setNotice: (notice) => set({ notice }),
  setError: (error) => set({ error }),

  refreshProjects: async () => {
    set({ loading: true, error: null });
    try {
      const projects = await listProjects();
      set({ projects, loading: false });
    } catch (e: any) {
      set({ loading: false, error: e?.message || 'Failed to load projects' });
    }
  },

  newProject: async (name) => {
    const p = createProject(name);
    await saveProject(p);
    const projects = [p, ...get().projects.filter(x => x.id !== p.id)];
    set({ projects, activeProjectId: p.id, selectedItemId: null, view: 'editor' });
    return p;
  },

  openProject: async (id) => {
    set({ loading: true, error: null });
    try {
      const p = await loadProject(id);
      if (!p) throw new Error('Project not found. It may have been deleted.');
      set({ activeProjectId: p.id, selectedItemId: null, view: 'editor', loading: false });
      // also ensure it's in list
      const exists = get().projects.some(x => x.id === p.id);
      if (!exists) set({ projects: [p, ...get().projects] });
    } catch (e: any) {
      set({ loading: false, error: e?.message || 'Failed to open project' });
    }
  },

  closeProject: () => set({ activeProjectId: null, selectedItemId: null, view: 'dashboard' }),

  saveActive: async () => {
    const p = get().getActive();
    if (!p) return;
    const updated = { ...p, updatedAt: Date.now() };
    await saveProject(updated);
    set({
      projects: [updated, ...get().projects.filter(x => x.id !== updated.id)],
    });
  },

  renameProject: async (id, name) => {
    const projects = get().projects;
    const p = projects.find(x => x.id === id);
    if (!p) return;
    const updated = { ...p, name: name.trim() || p.name, room: { ...p.room, name: name.trim() || p.room.name }, updatedAt: Date.now() };
    await saveProject(updated);
    set({ projects: projects.map(x => x.id === id ? updated : x).sort((a,b)=>b.updatedAt-a.updatedAt) });
  },

  duplicateProject: async (id) => {
    const p = get().projects.find(x => x.id === id) || await loadProject(id);
    if (!p) return;
    const copy = cloneProject(p);
    await saveProject(copy);
    set({ projects: [copy, ...get().projects] });
    set({ notice: `Project duplicated as "${copy.name}".` });
  },

  removeProject: async (id) => {
    await deleteProject(id);
    const projects = get().projects.filter(x => x.id !== id);
    const activeProjectId = get().activeProjectId === id ? null : get().activeProjectId;
    set({ projects, activeProjectId, view: activeProjectId ? get().view : 'rooms' });
  },

  updateActive: (mut) => {
    const id = get().activeProjectId;
    if (!id) return;
    const projects = get().projects;
    const p = projects.find(x => x.id === id);
    if (!p) return;
    const updated = mut({ ...p });
    updated.updatedAt = Date.now();
    // persist async (fire and forget but safe)
    saveProject(updated).catch(() => {/* surfaced on manual save */});
    set({ projects: [updated, ...projects.filter(x => x.id !== id)] });
  },

  selectItem: (id) => set({ selectedItemId: id }),

  addFurniture: (catalogId) => {
    const cat = getCatalogItem(catalogId);
    const p = get().getActive();
    if (!cat || !p) return;
    // place near center with small offset based on count
    const offset = (p.items.length % 5) * 0.3;
    const item: FurnitureItem = {
      id: newItemId(),
      catalogId: cat.id,
      name: cat.name,
      category: cat.category,
      position: { x: offset, y: 0, z: offset },
      rotation: { x: 0, y: 0, z: 0 },
      scale: { x: 1, y: 1, z: 1 },
      color: cat.defaultColor,
      material: cat.material,
    };
    const clamped = clampItemToRoom(item, p.room);
    get().updateActive(proj => ({ ...proj, items: [...proj.items, clamped] }));
    set({ selectedItemId: clamped.id, view: 'editor' });
  },

  updateItem: (id, patch) => {
    get().updateActive(proj => {
      const items = proj.items.map(it => {
        if (it.id !== id) return it;
        const merged = { ...it, ...patch, position: { ...it.position, ...(patch.position || {}) }, rotation: { ...it.rotation, ...(patch.rotation || {}) }, scale: { ...it.scale, ...(patch.scale || {}) } };
        return clampItemToRoom(merged, proj.room);
      });
      return { ...proj, items };
    });
  },

  moveItem: (id, pos) => {
    get().updateActive(proj => {
      const items = proj.items.map(it => it.id === id ? clampItemToRoom({ ...it, position: { ...it.position, ...pos } }, proj.room) : it);
      return { ...proj, items };
    });
  },

  removeItem: (id) => {
    get().updateActive(proj => ({ ...proj, items: proj.items.filter(i => i.id !== id) }));
    if (get().selectedItemId === id) set({ selectedItemId: null });
  },

  duplicateItem: (id) => {
    const p = get().getActive();
    if (!p) return;
    const src = p.items.find(i => i.id === id);
    if (!src) return;
    const copy: FurnitureItem = { ...JSON.parse(JSON.stringify(src)), id: newItemId(), position: { ...src.position, x: src.position.x + 0.2, z: src.position.z + 0.2 }, name: src.name + ' Copy' };
    const clamped = clampItemToRoom(copy, p.room);
    get().updateActive(proj => ({ ...proj, items: [...proj.items, clamped] }));
    set({ selectedItemId: clamped.id });
  },

  setRoom: (patch) => {
    get().updateActive(proj => {
      const room = { ...proj.room, ...patch };
      // keep items in bounds when room shrinks
      const items = proj.items.map(it => clampItemToRoom(it, room));
      return { ...proj, room, items };
    });
  },

  applyStyle: (style) => {
    const preset = STYLE_PRESETS[style];
    get().updateActive(proj => {
      const roomPatch = { ...preset.room };
      // resolve floor color from floor type if present
      if (roomPatch.floorType) {
        const f = FLOOR_OPTIONS.find(o => o.id === roomPatch.floorType);
        if (f) roomPatch.floorColor = f.color;
      }
      const room = { ...proj.room, ...roomPatch };
      // gently recolor some furniture for a coherent look (non-destructive: only if default-ish or just override accentable items)
      const accentMap: Record<DesignStyle, { fabric: string; wood: string; metal: string }> = {
        original: { fabric: '#7c8a9a', wood: '#caa57a', metal: '#d6c28b' },
        modern: { fabric: '#6f7f8f', wood: '#8a7a6a', metal: '#2f343a' },
        minimalist: { fabric: '#d9d6cf', wood: '#d8c9a8', metal: '#c9c6bf' },
        industrial: { fabric: '#5f666d', wood: '#6b4f3a', metal: '#3a3f45' },
        luxury: { fabric: '#8b7a6a', wood: '#6f4f2f', metal: '#c2a46d' },
        scandinavian: { fabric: '#aab7bf', wood: '#d2b48c', metal: '#d6d0c6' },
      };
      const pal = accentMap[style];
      const items = proj.items.map(it => {
        if (style === 'original') return it;
        const color = it.material === 'fabric' ? pal.fabric : it.material === 'wood' ? pal.wood : it.material === 'metal' ? pal.metal : it.color;
        return { ...it, color };
      });
      return { ...proj, style, room, items };
    });
  },

  addMedia: (assets) => {
    get().updateActive(proj => ({ ...proj, media: [...assets, ...proj.media] }));
  },
  removeMedia: (id) => {
    get().updateActive(proj => ({ ...proj, media: proj.media.filter(m => m.id !== id) }));
  },
  setReconstruction: (patch) => {
    get().updateActive(proj => ({ ...proj, reconstruction: { ...proj.reconstruction, ...patch } }));
  },
  importReconstructedModel: (name, dataUrl) => {
    get().updateActive(proj => ({
      ...proj,
      reconstruction: { ...proj.reconstruction, status: 'ready', progress: 100, message: `Imported model: ${name}`, importedModelName: name, importedModelDataUrl: dataUrl },
    }));
  },

  getActive: () => {
    const id = get().activeProjectId;
    if (!id) return null;
    return get().projects.find(p => p.id === id) || null;
  },
}));

