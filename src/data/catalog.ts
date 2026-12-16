import type { CatalogItem, DesignStyle, FloorType, RoomConfig } from '../types';

export const CATALOG: CatalogItem[] = [
  { id: 'sofa-3', name: '3-Seat Sofa', category: 'seating', defaultSize: { x: 2.2, y: 0.85, z: 0.9 }, defaultColor: '#7c8a9a', material: 'fabric', tags: ['living', 'sofa'] },
  { id: 'sofa-2', name: '2-Seat Sofa', category: 'seating', defaultSize: { x: 1.6, y: 0.82, z: 0.85 }, defaultColor: '#9aa6b2', material: 'fabric', tags: ['living', 'sofa'] },
  { id: 'armchair', name: 'Armchair', category: 'seating', defaultSize: { x: 0.9, y: 0.85, z: 0.85 }, defaultColor: '#b89b7a', material: 'fabric', tags: ['living', 'chair'] },
  { id: 'dining-chair', name: 'Dining Chair', category: 'seating', defaultSize: { x: 0.48, y: 0.9, z: 0.52 }, defaultColor: '#c9b8a3', material: 'wood', tags: ['dining', 'chair'] },
  { id: 'office-chair', name: 'Office Chair', category: 'seating', defaultSize: { x: 0.6, y: 1.05, z: 0.6 }, defaultColor: '#2f343a', material: 'fabric', tags: ['office', 'chair'] },

  { id: 'bed-queen', name: 'Queen Bed', category: 'beds', defaultSize: { x: 1.8, y: 0.95, z: 2.1 }, defaultColor: '#d8d2c8', material: 'fabric', tags: ['bedroom', 'bed'] },
  { id: 'bed-single', name: 'Single Bed', category: 'beds', defaultSize: { x: 1.0, y: 0.9, z: 2.0 }, defaultColor: '#d8d2c8', material: 'fabric', tags: ['bedroom', 'bed'] },

  { id: 'dining-table', name: 'Dining Table', category: 'tables', defaultSize: { x: 1.6, y: 0.75, z: 0.9 }, defaultColor: '#caa57a', material: 'wood', tags: ['dining', 'table'] },
  { id: 'coffee-table', name: 'Coffee Table', category: 'tables', defaultSize: { x: 1.1, y: 0.4, z: 0.6 }, defaultColor: '#b68a5e', material: 'wood', tags: ['living', 'table'] },
  { id: 'desk', name: 'Desk', category: 'tables', defaultSize: { x: 1.4, y: 0.75, z: 0.7 }, defaultColor: '#c8a97a', material: 'wood', tags: ['office', 'desk'] },
  { id: 'side-table', name: 'Side Table', category: 'tables', defaultSize: { x: 0.45, y: 0.5, z: 0.45 }, defaultColor: '#d2b48c', material: 'wood', tags: ['living', 'table'] },

  { id: 'wardrobe', name: 'Wardrobe', category: 'storage', defaultSize: { x: 1.6, y: 2.1, z: 0.6 }, defaultColor: '#e6e0d8', material: 'wood', tags: ['bedroom', 'storage'] },
  { id: 'shelf', name: 'Bookshelf', category: 'storage', defaultSize: { x: 1.0, y: 1.9, z: 0.35 }, defaultColor: '#c59b6d', material: 'wood', tags: ['storage', 'shelf'] },
  { id: 'tv-stand', name: 'TV Stand', category: 'storage', defaultSize: { x: 1.6, y: 0.5, z: 0.45 }, defaultColor: '#6b5a4a', material: 'wood', tags: ['living', 'storage'] },
  { id: 'cabinet', name: 'Cabinet', category: 'storage', defaultSize: { x: 1.0, y: 0.9, z: 0.45 }, defaultColor: '#ded7cc', material: 'wood', tags: ['storage'] },

  { id: 'floor-lamp', name: 'Floor Lamp', category: 'lighting', defaultSize: { x: 0.35, y: 1.7, z: 0.35 }, defaultColor: '#d6c28b', material: 'metal', tags: ['light'] },
  { id: 'table-lamp', name: 'Table Lamp', category: 'lighting', defaultSize: { x: 0.28, y: 0.55, z: 0.28 }, defaultColor: '#f0e2b6', material: 'metal', tags: ['light'] },
  { id: 'ceiling-light', name: 'Ceiling Light', category: 'lighting', defaultSize: { x: 0.5, y: 0.18, z: 0.5 }, defaultColor: '#f5f0dc', material: 'metal', tags: ['light', 'ceiling'] },

  { id: 'kitchen-counter', name: 'Kitchen Counter', category: 'kitchen', defaultSize: { x: 2.0, y: 0.9, z: 0.6 }, defaultColor: '#d9d4ca', material: 'stone', tags: ['kitchen', 'counter'] },
  { id: 'kitchen-island', name: 'Kitchen Island', category: 'kitchen', defaultSize: { x: 1.6, y: 0.92, z: 0.9 }, defaultColor: '#c8b9a6', material: 'wood', tags: ['kitchen', 'island'] },
  { id: 'kitchen-cabinet', name: 'Kitchen Cabinet', category: 'kitchen', defaultSize: { x: 0.8, y: 0.9, z: 0.55 }, defaultColor: '#e6e0d8', material: 'wood', tags: ['kitchen', 'cabinet'] },
  { id: 'refrigerator', name: 'Refrigerator', category: 'kitchen', defaultSize: { x: 0.7, y: 1.85, z: 0.7 }, defaultColor: '#cfd4d6', material: 'metal', tags: ['kitchen', 'appliance'] },

  { id: 'bathroom-vanity', name: 'Bathroom Vanity', category: 'bathroom', defaultSize: { x: 0.9, y: 0.88, z: 0.5 }, defaultColor: '#d8d2c8', material: 'wood', tags: ['bathroom', 'vanity'] },
  { id: 'toilet', name: 'Toilet', category: 'bathroom', defaultSize: { x: 0.42, y: 0.78, z: 0.72 }, defaultColor: '#f4f4f2', material: 'plastic', tags: ['bathroom'] },
  { id: 'bathtub', name: 'Bathtub', category: 'bathroom', defaultSize: { x: 1.7, y: 0.58, z: 0.78 }, defaultColor: '#f4f4f2', material: 'plastic', tags: ['bathroom', 'bath'] },
  { id: 'shower-screen', name: 'Shower Screen', category: 'bathroom', defaultSize: { x: 0.06, y: 1.9, z: 0.9 }, defaultColor: '#b9dced', material: 'glass', tags: ['bathroom', 'shower'] },

  { id: 'door', name: 'Door', category: 'doors_windows', defaultSize: { x: 0.9, y: 2.05, z: 0.08 }, defaultColor: '#b07a4a', material: 'wood', tags: ['door'] },
  { id: 'window', name: 'Window', category: 'doors_windows', defaultSize: { x: 1.2, y: 1.1, z: 0.1 }, defaultColor: '#a9d4f5', material: 'glass', tags: ['window'] },
  { id: 'sliding-door', name: 'Sliding Glass Door', category: 'doors_windows', defaultSize: { x: 1.8, y: 2.1, z: 0.08 }, defaultColor: '#b9dced', material: 'glass', tags: ['door', 'window'] },

  { id: 'rug', name: 'Rug', category: 'decor', defaultSize: { x: 1.8, y: 0.03, z: 1.2 }, defaultColor: '#9aa3ad', material: 'fabric', tags: ['decor', 'rug'] },
  { id: 'plant', name: 'Plant', category: 'decor', defaultSize: { x: 0.45, y: 1.1, z: 0.45 }, defaultColor: '#4f8a57', material: 'plastic', tags: ['decor', 'plant'] },
  { id: 'tv', name: 'TV Screen', category: 'decor', defaultSize: { x: 1.2, y: 0.7, z: 0.06 }, defaultColor: '#1a1d21', material: 'plastic', tags: ['decor', 'tv'] },
  { id: 'art', name: 'Wall Art', category: 'decor', defaultSize: { x: 1.0, y: 0.7, z: 0.05 }, defaultColor: '#6d8fb3', material: 'wood', tags: ['decor', 'art'] },
];

export const CATALOG_CATEGORIES: { id: CatalogItem['category']; label: string }[] = [
  { id: 'seating', label: 'Seating' },
  { id: 'beds', label: 'Beds' },
  { id: 'tables', label: 'Tables' },
  { id: 'storage', label: 'Storage' },
  { id: 'lighting', label: 'Lighting' },
  { id: 'kitchen', label: 'Kitchen' },
  { id: 'bathroom', label: 'Bathroom' },
  { id: 'doors_windows', label: 'Doors & Windows' },
  { id: 'decor', label: 'Decor' },
];

/** Room-based filters used by the mobile furniture library. */
export const ROOM_FILTERS: { id: string; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'bedroom', label: 'Bedroom' },
  { id: 'living', label: 'Living Room' },
  { id: 'kitchen', label: 'Kitchen' },
  { id: 'office', label: 'Office' },
  { id: 'bathroom', label: 'Bathroom' },
  { id: 'decor', label: 'Decorations' },
];

export function matchesRoomFilter(item: CatalogItem, filter: string): boolean {
  if (filter === 'all') return true;
  if (item.tags.includes(filter)) return true;
  if (filter === 'decor') return item.category === 'decor';
  if (filter === 'bedroom') return item.category === 'beds' || item.tags.includes('bedroom');
  if (filter === 'kitchen') return item.category === 'kitchen';
  if (filter === 'bathroom') return item.category === 'bathroom';
  if (filter === 'office') return item.tags.includes('office');
  if (filter === 'living') return item.tags.includes('living');
  return false;
}

export const FLOOR_OPTIONS: { id: FloorType; label: string; color: string }[] = [
  { id: 'oak', label: 'Oak Wood', color: '#caa472' },
  { id: 'lightOak', label: 'Light Oak', color: '#e2c89a' },
  { id: 'walnut', label: 'Walnut', color: '#7a5a3a' },
  { id: 'tile', label: 'Tile', color: '#d9d9d6' },
  { id: 'marble', label: 'Marble', color: '#eceae6' },
  { id: 'carpet', label: 'Carpet', color: '#9aa3ad' },
  { id: 'concrete', label: 'Concrete', color: '#a8adb2' },
];

export const WALL_COLORS = ['#f2efe9', '#e6dfd4', '#d7dbe0', '#b7c6d6', '#a9b8a3', '#d8c7b8', '#8e8f93', '#2f343a'];

export const STYLE_PRESETS: Record<DesignStyle, { label: string; room: Partial<RoomConfig>; accent: string; description: string }> = {
  original: { label: 'Original Room', room: {}, accent: '#8aa0b3', description: 'Keep your current room settings.' },
  modern: { label: 'Modern', room: { wallColor: '#eceae6', floorType: 'concrete', floorColor: '#a8adb2', ceilingColor: '#f7f7f5' }, accent: '#5f7f99', description: 'Clean lines, concrete floor, neutral palette.' },
  minimalist: { label: 'Minimalist', room: { wallColor: '#f5f3ef', floorType: 'lightOak', floorColor: '#e2c89a', ceilingColor: '#ffffff' }, accent: '#b8b1a6', description: 'Light, airy, uncluttered.' },
  industrial: { label: 'Industrial', room: { wallColor: '#cfd3d6', floorType: 'concrete', floorColor: '#8d9399', ceilingColor: '#ececec' }, accent: '#8a5a3a', description: 'Concrete, darker tones, raw feel.' },
  luxury: { label: 'Luxury', room: { wallColor: '#e8dfd2', floorType: 'marble', floorColor: '#eceae6', ceilingColor: '#faf8f4' }, accent: '#c2a46d', description: 'Marble floor, warm elegant walls.' },
  scandinavian: { label: 'Scandinavian', room: { wallColor: '#f2efe9', floorType: 'oak', floorColor: '#caa472', ceilingColor: '#ffffff' }, accent: '#8fae9a', description: 'Warm wood, soft white, cozy.' },
};

export function defaultRoom(): RoomConfig {
  return {
    name: 'Untitled Room',
    width: 5,
    length: 4,
    height: 2.7,
    wallColor: '#efece7',
    wallFinish: 'paint',
    floorType: 'oak',
    floorColor: '#caa472',
    ceilingColor: '#f8f7f4',
  };
}
