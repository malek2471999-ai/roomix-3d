import { create } from 'zustand';
import type { Project, FurnitureItem, ViewMode, MediaAsset, DesignStyle, RoomConfig, AINaturalLanguageCommand, AIDesignSuggestion, ReconstructionState, AIReconstructionResult } from '../types';
import { createProject, cloneProject, clampItemToRoom, getCatalogItem, newItemId } from '../utils';
import { saveProject, loadProject, deleteProject, listProjects } from '../storage/db';
import { STYLE_PRESETS, FLOOR_OPTIONS } from '../data/catalog';
import { AIProviderFactory } from '../ai/aiProvider';

const LAST_PROJECT_KEY = 'roomix:lastProjectId';
const FAV_KEY = 'roomix:favorites';
const ONBOARD_KEY = 'roomix:onboarded';

function loadFavs(): string[] { try { return JSON.parse(localStorage.getItem(FAV_KEY) || '[]'); } catch { return []; } }
function saveFavs(ids: string[]) { localStorage.setItem(FAV_KEY, JSON.stringify(ids)); }

interface HistoryState { past: Project[]; future: Project[]; }

interface AppState {
  view: ViewMode;
  projects: Project[];
  activeProjectId: string | null;
  selectedItemId: string | null;
  loading: boolean;
  error: string | null;
  notice: string | null;
  favorites: string[];
  onboarded: boolean;
  history: HistoryState;
  // navigation
  setView: (v: ViewMode) => void;
  setNotice: (n: string | null) => void;
  setError: (e: string | null) => void;
  // projects
  refreshProjects: () => Promise<void>;
  newProject: (name?: string) => Promise<Project>;
  ensureActiveProject: (name?: string) => Promise<Project>;
  openProject: (id: string) => Promise<void>;
  closeProject: () => void;
  saveActive: () => Promise<void>;
  renameProject: (id: string, name: string) => Promise<void>;
  duplicateProject: (id: string) => Promise<void>;
  removeProject: (id: string) => void;
  updateActive: (mut: (p: Project) => Project, recordHistory?: boolean) => void;
  // editor
  selectItem: (id: string | null) => void;
  addFurniture: (catalogId: string) => void;
  updateItem: (id: string, patch: Partial<FurnitureItem>) => void;
  moveItem: (id: string, pos: { x: number; y: number; z: number }) => void;
  commitMove: (before: Project) => void;
  removeItem: (id: string) => void;
  duplicateItem: (id: string) => void;
  setRoom: (patch: Partial<RoomConfig>) => void;
  applyStyle: (style: DesignStyle) => void;
  // media / reconstruction
  addMedia: (assets: MediaAsset[]) => void;
  removeMedia: (id: string) => void;
  setReconstruction: (patch: Partial<ReconstructionState>) => void;
  importReconstructedModel: (name: string, dataUrl: string) => void;
  // AI
  processAIReconstruction: (images: File[], video?: File) => Promise<AIReconstructionResult | null>;
  processAINaturalLanguage: (command: string, context: any) => Promise<AINaturalLanguageCommand | null>;
  generateAINDesignSuggestion: (style?: 'modern' | 'minimalist' | 'luxury' | 'scandinavian' | 'industrial' | 'original') => Promise<AIDesignSuggestion | null>;
  projectReconstructionFromResult: (result: AIReconstructionResult) => Partial<ReconstructionState>;
  parsePositionOffset: (reason: string) => { x: number; y: number; z: number };
  // misc
  toggleFavorite: (catalogId: string) => void;
  setOnboarded: () => void;
  resetOnboarding: () => void;
  restoreLastProject: () => Promise<void>;
  undo: () => void;
  redo: () => void;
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
  favorites: loadFavs(),
  onboarded: localStorage.getItem(ONBOARD_KEY) === '1',
  history: { past: [], future: [] },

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
    localStorage.setItem(LAST_PROJECT_KEY, p.id);
    const projects = [p, ...get().projects.filter(x => x.id !== p.id)];
    set({ projects, activeProjectId: p.id, selectedItemId: null, view: 'editor', history: { past: [], future: [] } });
    return p;
  },

  ensureActiveProject: async (name) => {
    const existing = get().getActive();
    if (existing) return existing;
    // Create silently so the current screen (and its local state) stays mounted.
    const p = createProject(name);
    await saveProject(p);
    localStorage.setItem(LAST_PROJECT_KEY, p.id);
    const projects = [p, ...get().projects.filter(x => x.id !== p.id)];
    set({ projects, activeProjectId: p.id, selectedItemId: null, history: { past: [], future: [] } });
    return p;
  },

  openProject: async (id) => {
    set({ loading: true, error: null });
    try {
      const p = await loadProject(id);
      if (!p) throw new Error('Project not found. It may have been deleted.');
      localStorage.setItem(LAST_PROJECT_KEY, p.id);
      set({ activeProjectId: p.id, selectedItemId: null, view: 'editor', loading: false, history: { past: [], future: [] } });
      const exists = get().projects.some(x => x.id === p.id);
      if (!exists) set({ projects: [p, ...get().projects] });
    } catch (e: any) {
      set({ loading: false, error: e?.message || 'Failed to open project' });
    }
  },

  closeProject: () => set({ activeProjectId: null, selectedItemId: null, view: 'dashboard', history: { past: [], future: [] } }),

  saveActive: async () => {
    const p = get().getActive();
    if (!p) return;
    const updated = { ...p, updatedAt: Date.now() };
    await saveProject(updated);
    localStorage.setItem(LAST_PROJECT_KEY, updated.id);
    set({ projects: [updated, ...get().projects.filter(x => x.id !== updated.id)] });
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
    if (localStorage.getItem(LAST_PROJECT_KEY) === id) localStorage.removeItem(LAST_PROJECT_KEY);
    set({ projects, activeProjectId, view: activeProjectId ? get().view : 'rooms' });
  },

  updateActive: (mut, recordHistory = true) => {
    const id = get().activeProjectId;
    if (!id) return;
    const projects = get().projects;
    const p = projects.find(x => x.id === id);
    if (!p) return;
    const before = JSON.parse(JSON.stringify(p)) as Project;
    const updated = mut(JSON.parse(JSON.stringify(p)));
    updated.updatedAt = Date.now();
    saveProject(updated).catch(() => {});
    localStorage.setItem(LAST_PROJECT_KEY, updated.id);
    set((s) => ({
      projects: [updated, ...projects.filter(x => x.id !== id)],
      history: recordHistory
        ? { past: [...s.history.past.slice(-30), before], future: [] }
        : s.history,
    }));
  },

  selectItem: (id) => set({ selectedItemId: id }),

  addFurniture: (catalogId) => {
    const cat = getCatalogItem(catalogId);
    const p = get().getActive();
    if (!cat || !p) return;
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
    try { navigator.vibrate?.(10); } catch {}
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
    }, false); // don't spam history during drag
  },
  commitMove: (before) => {
    const current = get().getActive();
    if (!current) return;
    saveProject(current).catch(()=>{});
    set((s) => ({ history: { past: [...s.history.past.slice(-30), before], future: [] } }));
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
      const items = proj.items.map(it => clampItemToRoom(it, room));
      return { ...proj, room, items };
    });
  },

  applyStyle: (style) => {
    const preset = STYLE_PRESETS[style];
    get().updateActive(proj => {
      const roomPatch = { ...preset.room };
      if (roomPatch.floorType) {
        const f = FLOOR_OPTIONS.find(o => o.id === roomPatch.floorType);
        if (f) roomPatch.floorColor = f.color;
      }
      const room = { ...proj.room, ...roomPatch };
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

  addMedia: (assets) => { get().updateActive(proj => ({ ...proj, media: [...assets, ...proj.media] })); },
  removeMedia: (id) => { get().updateActive(proj => ({ ...proj, media: proj.media.filter(m => m.id !== id) })); },
  setReconstruction: (patch) => { get().updateActive(proj => ({ ...proj, reconstruction: { ...proj.reconstruction, ...patch } })); },
  importReconstructedModel: (name, dataUrl) => {
    get().updateActive(proj => ({
      ...proj,
      reconstruction: { ...proj.reconstruction, status: 'ready', progress: 100, message: `Imported model: ${name}`, importedModelName: name, importedModelDataUrl: dataUrl },
    }));
  },

  processAIReconstruction: async (images: File[], video?: File) => {
    const result = await AIProviderFactory.processReconstruction('browser-vision', images, video);
    if (result) {
      const normalized = result as unknown as AIReconstructionResult;
      set((s) => ({
        projects: s.projects.map(p => 
          p.id === s.activeProjectId ? { ...p, reconstruction: { ...p.reconstruction, ...get().projectReconstructionFromResult(normalized) } } : p
        ),
      }));
    }
    return result as unknown as AIReconstructionResult | null;
  },

  projectReconstructionFromResult: (result: AIReconstructionResult): Partial<ReconstructionState> => {
    const geometry = result.geometry;
    const confidenceLevel = (value: number) => value > 0.8 ? 'verified' : value > 0.5 ? 'high' : value > 0.2 ? 'medium' : value > 0 ? 'low' : 'very-low';
    return {
      status: result.status === 'partial' ? 'manual' : result.status === 'success' ? 'ready' : result.status,
      progress: 100,
      message: result.message,
      geometry: geometry.width > 0 && geometry.length > 0 
        ? { width: geometry.width, length: geometry.length, height: geometry.height, confidence: geometry.confidence, source: geometry.source, verified: geometry.verified, confidenceLevel: confidenceLevel(geometry.confidence), warnings: geometry.warnings || [] }
        : undefined,
      elements: result.elements.length > 0 ? result.elements.map(el => ({
        type: el.type, position: el.position, dimensions: el.dimensions, confidence: confidenceLevel(el.confidence as unknown as number), polygon: el.polygon
      })) : undefined,
      furniture: result.furniture.length > 0 ? result.furniture.map(fu => ({
        catalogId: fu.catalogId, position: fu.position, rotation: fu.rotation, scale: fu.scale, confidence: confidenceLevel(fu.confidence as unknown as number)
      })) : undefined,
      stages: result.stages
    };
  },

  processAINaturalLanguage: async (command: string, context: any) => {
    const result = await AIProviderFactory.processNaturalLanguage('browser-vision', command, context);
    if (result) {
      set({ notice: `Command parsed: ${result.intent} (confidence: ${(result.confidence*100).toFixed(0)}%)` });
    }
    return result;
  },

  generateAINDesignSuggestion: async (style?: 'modern' | 'minimalist' | 'luxury' | 'scandinavian' | 'industrial' | 'original') => {
    const result = await AIProviderFactory.generateDesignSuggestion('browser-vision', get().getActive(), style);
    if (result) {
      // Apply the design suggestion furniture adjustments
      const p = get().getActive();
      if (p && result.furnitureAdjustments.length > 0) {
        const items = [...p.items];
        for (const adj of result.furnitureAdjustments) {
          const existing = items.find(i => i.catalogId === adj.catalogId);
          if (existing) {
            // Apply adjustment to existing item
            get().updateItem(existing.id, {
              position: { ...existing.position, ...get().parsePositionOffset(adj.reason) },
              rotation: { ...existing.rotation, y: existing.rotation.y + (adj.reason.includes('rotate') ? Math.PI/8 : 0) }
            });
          } else {
            // Add new item based on adjustment
            const cat = getCatalogItem(adj.catalogId);
            if (cat) {
              const item: FurnitureItem = {
                id: newItemId(),
                catalogId: adj.catalogId,
                name: cat.name,
                category: cat.category,
                position: { x: 0, y: 0, z: 0 },
                rotation: { x: 0, y: 0, z: 0 },
                scale: { x: 1, y: 1, z: 1 },
                color: cat.defaultColor,
                material: cat.material,
              };
              const clamped = clampItemToRoom(item, p.room);
              items.push(clamped);
              get().updateActive(proj => ({ ...proj, items }));
            }
          }
        }
      }
      set({ notice: `Design suggestion: ${result.style} style. ${result.furnitureAdjustments.length} furniture adjustments. ` + 
        `Colors: ${result.colorPalette.join(', ')}. Materials: ${result.materialRecommendations.join(', ')}.` });
    } else {
      set({ notice: 'AI design suggestion unavailable. Provider not enabled.' });
    }
    return result;
  },

  parsePositionOffset: (reason: string): {x: number; y: number; z: number} => {
    const offset: {x: number; y: number; z: number} = { x: 0, y: 0, z: 0 };
    const lower = reason.toLowerCase();
    if (lower.includes('left')) offset.x = -0.5;
    if (lower.includes('right')) offset.x = 0.5;
    if (lower.includes('forward')) offset.z = -0.5;
    if (lower.includes('back')) offset.z = 0.5;
    if (lower.includes('center')) offset.x = 0;
    return offset;
  },

  toggleFavorite: (catalogId) => {
    const favs = get().favorites.includes(catalogId) ? get().favorites.filter(x => x !== catalogId) : [...get().favorites, catalogId];
    saveFavs(favs);
    set({ favorites: favs });
  },
  setOnboarded: () => { localStorage.setItem(ONBOARD_KEY, '1'); set({ onboarded: true }); },
  resetOnboarding: () => { localStorage.removeItem(ONBOARD_KEY); set({ onboarded: false }); },
  restoreLastProject: async () => {
    const id = localStorage.getItem(LAST_PROJECT_KEY);
    if (!id) return;
    const p = await loadProject(id);
    if (p) {
      set((s) => ({ activeProjectId: p.id, projects: s.projects.some(x=>x.id===p.id) ? s.projects : [p, ...s.projects] }));
    }
  },

  undo: () => {
    const { past, future } = get().history;
    const current = get().getActive();
    if (!past.length || !current) return;
    const prev = past[past.length - 1];
    const newPast = past.slice(0, -1);
    saveProject(prev).catch(()=>{});
    set((s) => ({
      projects: [prev, ...s.projects.filter(x => x.id !== prev.id)],
      history: { past: newPast, future: [current, ...future].slice(0, 30) },
      selectedItemId: s.selectedItemId && prev.items.some(i=>i.id===s.selectedItemId) ? s.selectedItemId : null,
    }));
  },
  redo: () => {
    const { past, future } = get().history;
    const current = get().getActive();
    if (!future.length || !current) return;
    const next = future[0];
    const newFuture = future.slice(1);
    saveProject(next).catch(()=>{});
    set((s) => ({
      projects: [next, ...s.projects.filter(x => x.id !== next.id)],
      history: { past: [...past, current].slice(-30), future: newFuture },
      selectedItemId: s.selectedItemId && next.items.some(i=>i.id===s.selectedItemId) ? s.selectedItemId : null,
    }));
  },

  getActive: () => {
    const id = get().activeProjectId;
    if (!id) return null;
    return get().projects.find(p => p.id === id) || null;
  },
}));