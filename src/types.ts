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

/** Confidence levels for reconstruction quality */
export type ReconstructionConfidence = 'very-low' | 'low' | 'medium' | 'high' | 'verified';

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

export interface DetectedElement {
  type: 'wall' | 'floor' | 'ceiling' | 'door' | 'window';
  position: { x: number; y: number; z: number };
  dimensions: { width: number; height: number; depth: number };
  confidence: ReconstructionConfidence;
  polygon?: number[];
}

export interface DetectedFurniture {
  catalogId: string;
  position: { x: number; y: number; z: number };
  rotation: { x: number; y: number; z: number };
  scale: { x: number; y: number; z: number };
  confidence: ReconstructionConfidence;
}

/** Media asset stored locally in a project */
export interface MediaAsset {
  id: string;
  name: string;
  type: 'image' | 'video';
  mime: string;
  size: number;
  dataUrl: string; // stored locally for persistence
  addedAt: number;
}

/** Stages of the reconstruction pipeline */
export type ReconstructionStage = 
  | 'image_validation'
  | 'frame_extraction' 
  | 'feature_detection'
  | 'pose_estimation'
  | 'triangulation'
  | 'mesh_generation'
  | 'manual_correction';

export interface EstimatedRoomGeometry {
  width: number;      // meters (x), 0 if unknown
  length: number;     // meters (z), 0 if unknown
  height: number;     // meters (y), 0 if unknown
  confidence: number; // 0-1, based on image quality and feature overlap
  source: 'photogrammetry' | 'depth_slam' | 'manual' | 'hybrid';
  verified: boolean;  // true if user has confirmed/corrected dimensions
  confidenceLevel: ReconstructionConfidence;
  warnings: string[]; // Missing data, low confidence, etc.
}

/** Complete AI reconstruction result - never contains invented dimensions */
export interface AIReconstructionResult {
  status: 'success' | 'failed' | 'partial' | 'manual';
  geometry: EstimatedRoomGeometry;
  elements: DetectedElement[];
  furniture: DetectedFurniture[];
  message: string; // Human-readable status message
  timestamp: number;
  stages: ReconstructionStage[];
}

/** Natural language command interpretation */
export type AINaturalLanguageIntent = 
  | 'redesign' 
  | 'reposition' 
  | 'rescale' 
  | 'change_style' 
  | 'add_furniture' 
  | 'remove_furniture' 
  | 'measure' 
  | 'unknown';

export interface AINaturalLanguageCommand {
  intent: AINaturalLanguageIntent;
  description: string;
  parsedParameters: Record<string, any>;
  confidence: number; // 0-1, based on parsing reliability
}

/** AI design suggestion - style-based, not geometry-inventing */
export interface AIDesignSuggestion {
  id: string;
  style: 'modern' | 'minimalist' | 'luxury' | 'scandinavian' | 'industrial';
  description: string; // Human-readable design description
  furnitureAdjustments: Array<{ catalogId: string; action: string; reason: string }>;
  colorPalette: string[]; // Hex colors, derived from style
  materialRecommendations: string[]; // Material types, derived from style
  estimatedImpact: 'low' | 'medium' | 'high'; // Estimated effort to implement
}

/** Project interface */
export type ReconstructionStatus = 'idle' | 'uploading' | 'analyzing' | 'processing' | 'ready' | 'failed' | 'manual';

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

/** Reconstruction state stored in project (subset of AIReconstructionResult) */
export interface ReconstructionState {
  status: ReconstructionStatus;
  progress: number; // 0-100
  message: string;
  geometry?: EstimatedRoomGeometry; // Optional: from AI processing
  elements?: DetectedElement[]; // Optional: detected architectural elements
  furniture?: DetectedFurniture[]; // Optional: detected furniture
  importedModelName?: string;
  importedModelDataUrl?: string; // glb data url if imported
  stages: ReconstructionStage[];
}

/** Catalog item from the furniture library */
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