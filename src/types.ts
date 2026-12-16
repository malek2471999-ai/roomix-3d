export type ViewMode = 'dashboard' | 'rooms' | 'scan' | 'editor' | 'furniture' | 'settings';

export type DesignStyle = 'original' | 'modern' | 'minimalist' | 'industrial' | 'luxury' | 'scandinavian';

export type FloorType = 'oak' | 'lightOak' | 'walnut' | 'tile' | 'marble' | 'carpet' | 'concrete';
export type WallFinish = 'paint' | 'plaster' | 'brick';

export interface Vec3 { x: number; y: number; z: number; }

export interface RoomConfig {
  name: string;
  width: number;   // meters (x)
  length: number;  // meters (z)
  height: number;  // meters (y)
  wallColor: string;
  wallFinish: WallFinish;
  floorType: FloorType;
  floorColor: string;
  ceilingColor: string;
}

export type FurnitureCategory = 'seating' | 'beds' | 'tables' | 'storage' | 'lighting' | 'doors_windows' | 'decor' | 'kitchen' | 'bathroom';

export interface FurnitureItem {
  id: string;
  catalogId: string;
  name: string;
  category: FurnitureCategory;
  position: Vec3;
  rotation: Vec3; // radians, y is main
  scale: Vec3;
  color: string;
  material: 'fabric' | 'wood' | 'metal' | 'glass' | 'plastic' | 'stone';
}

export interface MediaAsset {
  id: string;
  name: string;
  type: 'image' | 'video';
  mime: string;
  size: number;
  dataUrl: string; // stored locally for persistence
  addedAt: number;
}

export type ReconstructionStatus = 'idle' | 'uploading' | 'analyzing' | 'processing' | 'ready' | 'failed' | 'manual';

export interface ReconstructionState {
  status: ReconstructionStatus;
  progress: number; // 0-100
  message: string;
  importedModelName?: string;
  importedModelDataUrl?: string; // glb data url if imported
}

export interface Project {
  id: string;
  name: string;
  createdAt: number;
  updatedAt: number;
  room: RoomConfig;
  items: FurnitureItem[];
  media: MediaAsset[];
  reconstruction: ReconstructionState;
  style: DesignStyle;
  notes: string;
}

export interface CatalogItem {
  id: string;
  name: string;
  category: FurnitureCategory;
  defaultSize: Vec3; // meters
  defaultColor: string;
  material: FurnitureItem['material'];
  priceHint?: string;
  tags: string[];
}
