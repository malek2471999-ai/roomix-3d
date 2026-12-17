import type { Project, FurnitureItem, RoomConfig } from '../types';
import { defaultRoom, CATALOG } from '../data/catalog';

function uuid(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return 'id-' + Math.random().toString(36).slice(2) + Date.now().toString(36);
}

export function createProject(name?: string): Project {
  const now = Date.now();
  const room: RoomConfig = { ...defaultRoom(), name: name?.trim() || 'My Room' };
  return {
    id: uuid(),
    name: name?.trim() || 'My Room',
    createdAt: now,
    updatedAt: now,
    room,
    items: [],
    media: [],
    reconstruction: { status: 'idle', progress: 0, message: 'No media uploaded yet.', stages: [] },
    style: 'original',
    notes: '',
  };
}

export function cloneProject(p: Project): Project {
  const now = Date.now();
  return {
    ...JSON.parse(JSON.stringify(p)),
    id: uuid(),
    name: p.name + ' (Copy)',
    createdAt: now,
    updatedAt: now,
  };
}

export function newItemId(): string { return uuid(); }

export function clamp(n: number, min: number, max: number) { return Math.min(max, Math.max(min, n)); }

export function formatMeters(m: number): string {
  const cm = Math.round(m * 100);
  const meters = Math.floor(cm / 100);
  const rem = Math.abs(cm % 100);
  if (meters === 0) return `${cm} cm`;
  if (rem === 0) return `${meters} m`;
  return `${meters} m ${rem} cm`;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
}

export function roomArea(room: RoomConfig): number { return room.width * room.length; }
export function roomVolume(room: RoomConfig): number { return room.width * room.length * room.height; }

export function isImageFile(file: File) { return file.type.startsWith('image/'); }
export function isVideoFile(file: File) { return file.type.startsWith('video/'); }

export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function downloadText(text: string, filename: string, mime = 'application/json') {
  downloadBlob(new Blob([text], { type: mime }), filename);
}

export function slugify(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'roomix-project';
}

export function snap(v: number, step = 0.05) { return Math.round(v / step) * step; }

export function getCatalogItem(catalogId: string) {
  return CATALOG.find(c => c.id === catalogId);
}

export function itemSize(item: FurnitureItem) {
  const cat = getCatalogItem(item.catalogId);
  const base = cat?.defaultSize ?? { x: 1, y: 1, z: 1 };
  return { x: base.x * item.scale.x, y: base.y * item.scale.y, z: base.z * item.scale.z };
}

export function clampItemToRoom(item: FurnitureItem, room: RoomConfig): FurnitureItem {
  const size = itemSize(item);
  const hx = size.x / 2;
  const hz = size.z / 2;
  const minX = -room.width / 2 + hx;
  const maxX = room.width / 2 - hx;
  const minZ = -room.length / 2 + hz;
  const maxZ = room.length / 2 - hz;
  return {
    ...item,
    position: {
      x: clamp(item.position.x, Math.min(minX, maxX), Math.max(minX, maxX)),
      y: Math.max(0, item.position.y),
      z: clamp(item.position.z, Math.min(minZ, maxZ), Math.max(minZ, maxZ)),
    },
  };
}
