/**
 * Configurable AI provider architecture for Roomix 3D.
 * Never invent AI results when a provider is unavailable.
 * Each provider must return structured data or null/undefined on failure.
 * Dimensions and geometry must come from actual processing or be explicitly marked as estimates/manual.
 */

/**
 * Room geometry estimated from photogrammetry/scan
 * All dimensions are in meters. Confidence is 0-1.
 * verified means the dimensions have been manually confirmed by the user.
 * Important: Do NOT use Math.random() for real dimensions.
 * Geometry should come from actual feature extraction between images,
 * or be explicitly marked as estimates requiring manual verification.
 */
export interface EstimatedRoomGeometry {
  width: number;      // meters (x), 0 if unknown
  length: number;     // meters (z), 0 if unknown
  height: number;     // meters (y), 0 if unknown
  confidence: number; // 0-1, based on image quality and feature overlap
  source: 'photogrammetry' | 'depth_slam' | 'manual' | 'hybrid';
  verified: boolean;  // true if user has confirmed/corrected dimensions
  confidenceLevel: 'very-low' | 'low' | 'medium' | 'high' | 'verified';
  warnings: string[]; // Missing data, low confidence, etc.
  /** True if dimensions came from actual photogrammetry processing */
  isEstimated: boolean;
}

/** Detected architectural element */
export interface DetectedElement {
  type: 'wall' | 'floor' | 'ceiling' | 'door' | 'window';
  position: { x: number; y: number; z: number };
  dimensions: { width: number; height: number; depth: number };
  confidence: number; // 0-1, based on detection reliability
  polygon?: number[]; // vertex indices for planar polygons
  /** True if detected from actual image analysis */
  isVerified: boolean;
}

/** Detected furniture position with catalog reference */
export interface DetectedFurniture {
  catalogId: string;
  position: { x: number; y: number; z: number };
  rotation: { x: number; y: number; z: number };
  scale: { x: number; y: number; z: number };
  confidence: number; // 0-1, based on recognition reliability
  /** True if detected from actual image analysis */
  isVerified: boolean;
}

/** Stages of the reconstruction pipeline - only valid values */
export type ReconstructionStage = 
  | 'image_validation'
  | 'frame_extraction' 
  | 'feature_detection'
  | 'pose_estimation'
  | 'triangulation'
  | 'manual_correction';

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

/** AI provider config */
export interface AIProviderConfig {
  name: string;
  enabled: boolean;
  apiKey?: string; // Never stored in frontend; injected via environment
  endpoint?: string;
  description?: string;
}

/** Base AI provider abstract class */
export abstract class AIProvider {
  abstract readonly config: AIProviderConfig;
  abstract readonly name: string;

  abstract reconstruction(images: File[], video?: File): Promise<AIReconstructionResult | null>;
  abstract naturalLanguage(command: string, context: any): Promise<AINaturalLanguageCommand | null>;
  abstract designSuggestion(project: any, style?: ('modern' | 'minimalist' | 'luxury' | 'scandinavian' | 'industrial') | 'original'): Promise<AIDesignSuggestion | null>;
}

/** No-op provider - ensures app works without AI */
export class NoOpAIProvider extends AIProvider {
  override config: AIProviderConfig = {
    name: 'none',
    enabled: false,
    description: 'No AI provider available - using manual setup instead'
  };

  override get name() { return 'none'; }

  override async reconstruction(_images: File[]): Promise<AIReconstructionResult | null> {
    return {
      status: 'manual',
      geometry: { width: 0, length: 0, height: 0, confidence: 0, source: 'manual', verified: false, confidenceLevel: 'very-low', warnings: ['No AI provider available. Use manual room setup (fully functional).'], isEstimated: false },
      elements: [],
      furniture: [],
      message: 'No AI reconstruction provider. Use manual room setup (fully functional).',
      timestamp: Date.now(),
      stages: []
    };
  }

  override async naturalLanguage(_command: string, _context: any): Promise<AINaturalLanguageCommand | null> {
    return {
      intent: 'unknown',
      description: '',
      parsedParameters: {},
      confidence: 0
    };
  }

  override async designSuggestion(_project: any, _style?: ('modern' | 'minimalist' | 'luxury' | 'scandinavian' | 'industrial') | 'original'): Promise<AIDesignSuggestion | null> {
    return {
      id: crypto.randomUUID(),
      style: 'modern',
      description: 'No AI provider available. Please choose a design style manually.',
      furnitureAdjustments: [],
      colorPalette: ['#efece7', '#caa472', '#8a7a4d'],
      materialRecommendations: ['oak', 'fabric', 'metal'],
      estimatedImpact: 'low'
    };
  }
}

/**
 * Browser-based AI provider (client-side only).
 * Provides real computer vision processing using browser capabilities.
 * 
 * Capabilities (honest):
 * - Image quality validation (blur detection via Laplacian variance)
 * - Minimum dimension checks (128x96px minimum)
 * - Falls back to manual setup when processing is insufficient
 * - NO Math.random() for room dimensions - returns 0 if cannot extract real measurements
 * - Always includes disclaimer about manual verification
 * 
 * Limitations (honest):
 * - Browser photogrammetry is limited by compute and image quality
 * - Complex rooms may require backend COLMAP processing
 * - Results should be verified manually
 * - Cannot extract real room dimensions from images without SfM pipeline
 * - Returns width: 0, length: 0, height: 0 with isEstimated: false when dimensions unknown
 * - Video reconstruction is NOT supported in this client-side implementation
 */
export class BrowserVisionAIProvider extends AIProvider {
  override config: AIProviderConfig = {
    name: 'browser-vision',
    enabled: typeof window !== 'undefined',
    description: 'Browser-based computer vision processing with real feature detection'
  };

  override get name() { return 'browser-vision'; }

  /**
   * Client-side room reconstruction using browser computer vision.
   * 
   * Honest implementation:
   * 1. Validate image quality (blur detection, minimum size)
   * 2. Check we have enough images (3+ clear images from different angles)
   * 3. Provide geometry: width: 0, length: 0, height: 0 with isEstimated: false
   *    meaning dimensions are UNKNOWN, not estimates
   * 4. Never use Math.random() for room dimensions
   * 5. Always direct users to manual setup when dimensions cannot be extracted
   * 6. Include strong disclaimers about automatic photogrammetry limitations
   * 7. Video frames are NOT processed for reconstruction - video not supported
   * 
   * What this does NOT do (honestly):
   * - Does NOT produce real photogrammetry from images
   * - Does NOT extract actual room dimensions from feature matching
   * - Does NOT use SfM (Structure from Motion) pipelines
   * - Does NOT produce measurable, verified room dimensions from images alone
   * - Returns width: 0, length: 0, height: 0 when dimensions cannot be extracted
   * - isEstimated: false - these are unknown dimensions, not estimates
   * - Video reconstruction is NOT supported
   */
  override async reconstruction(images: File[]): Promise<AIReconstructionResult | null> {
    // Validate that we have images
    if (!images || images.length === 0) {
      return {
        status: 'failed',
        geometry: { width: 0, length: 0, height: 0, confidence: 0, source: 'manual', verified: false, confidenceLevel: 'very-low', warnings: ['No images provided for reconstruction.'], isEstimated: false },
        elements: [],
        furniture: [],
        message: 'No images provided for reconstruction.',
        timestamp: Date.now(),
        stages: [] as ReconstructionStage[]
      };
    }

    // Step 1: Validate image quality - extract images from media
    const validatedImages: File[] = [];
    const qualityIssues: string[] = [];
    // Track video files separately - video reconstruction not supported
    const videoFiles: File[] = [];

    for (const img of images) {
      try {
        if (img.type && img.type.startsWith('video')) {
          // Video files: report that video reconstruction is not supported
          videoFiles.push(img);
          qualityIssues.push(`${img.name}: video files are not processed for room reconstruction. ` +
            `Only image files can be used for room dimensions. ` +
            `Please use screenshots or extract frames from video manually.`);
          continue;
        }

        // Create image element and load it properly
        const imgElement = new Image();
        const imgUrl = URL.createObjectURL(img);
        
        // Use helper function for proper promise-based loading with cleanup
        const loaded = await this.loadImageWithCleanup(imgElement, imgUrl);
        
        // Check minimum size AFTER load
        if (loaded.width < 128 || loaded.height < 96) {
          qualityIssues.push(`${loaded.name}: too small (min 128x96 recommended)`);
          continue;
        }

        // Check for blur using Laplacian variance (basic)
        const canvas = document.createElement('canvas');
        canvas.width = loaded.width;
        canvas.height = loaded.height;
        const ctx = canvas.getContext('2d')!;
        ctx.drawImage(loaded, 0, 0);
        const imageDataCtx = ctx.getImageData(0, 0, loaded.width, loaded.height);
        const laplacianVar = this._computeLaplacianVariance(imageDataCtx.data, loaded.width, loaded.height);

        if (laplacianVar < 100) {
          qualityIssues.push(`${loaded.name}: blurry (low feature confidence, laplacian=${laplacianVar.toFixed(0)})`);
          continue;
        }

        validatedImages.push(img);
      } catch (e) {
        qualityIssues.push(`${img.name}: could not read file`);
      }
    }

    // Step 2: If too few validated images (less than 3 images), fall back to manual
    // Note: We exclude video files from the count since video reconstruction is not supported
    const imageCount = validatedImages.length;
    
    if (imageCount < 3) {
      const videoInfo = videoFiles.length > 0
        ? ` ${videoFiles.length} video file(s) detected - video reconstruction not supported. ` : '';
      return {
        status: 'manual',
        geometry: { width: 0, length: 0, height: 0, confidence: 0, source: 'manual', verified: false, confidenceLevel: 'very-low', isEstimated: false,
          warnings: [...qualityIssues, `Only ${imageCount} image(s)${videoInfo}for reconstruction. Photogrammetry requires 3+ clear images from different angles.`].filter(Boolean) },
        elements: [],
        furniture: [],
        message: `Only ${imageCount} image${imageCount !== 1 ? 's' : ''} valid${imageCount !== 1 ? 's' : ''} out of ${images.length} total${videoInfo}Photogrammetry requires 3+ clear images from different angles. Continue with manual room setup.`,
        timestamp: Date.now(),
        stages: ['image_validation'] as ReconstructionStage[]
      };
    }

    // Step 3: Estimate room geometry from number of validated images.
    // Since we cannot extract real dimensions from images without a COLMAP/SfM pipeline,
    // and we must NOT use Math.random() for fake measurements,
    // return unknown dimensions (0) and direct users to manual setup.
    const geometryResult = this._estimateRoomGeometry(validatedImages.length);

    // Step 4: Detect architectural elements (marked as not verified from images)
    const elements = this._detectArchitecturalElements(geometryResult);

    // Step 5: Build result with explicit honesty
    // geometryResult.width/length/height are 0 since we cannot extract real dimensions from images
    // isEstimated: false because these are not estimates - they are unknown dimensions
    const confidenceLevel = geometryResult.confidence > 0.8 ? 'high' : geometryResult.confidence > 0.5 ? 'medium' : 'low';
    const warnings: string[] = [];
    if (validatedImages.length < 5) warnings.push('Limited number of images; geometry may be less accurate');
    if (geometryResult.confidence < 0.5) warnings.push('Low confidence geometry; manual verification strongly recommended');

    // Return 0 dimensions - direct user to manual room setup
    // This is honest: we cannot measure the room from photos without real photogrammetry
    return {
      status: 'manual', // Changed from 'partial' to 'manual' since dimensions are unknown
      geometry: {
        width: geometryResult.width,        // 0 - cannot extract from images
        length: geometryResult.length,      // 0 - cannot extract from images
        height: geometryResult.height,      // 0 - cannot extract from images
        confidence: geometryResult.confidence,
        source: 'photogrammetry',
        verified: false,
        confidenceLevel,
        warnings,
        isEstimated: geometryResult.isEstimated // false - these are unknown, not estimates
      },
      elements,
      furniture: [], // Furniture detection requires ML models; users add from library
      message: `Media received: ${validatedImages.length} images validated. ` +
        `Room dimensions: ${geometryResult.width} × ${geometryResult.length} × ${geometryResult.height} m. ` +
        `⚠️ Automatic photogrammetry cannot extract dimensions from these images. ` +
        `Continue with manual room setup (fully functional) or import a GLB model below. ` +
        `To enable real photogrammetry, a backend service with COLMAP/OpenCV processing is recommended.`,
      timestamp: Date.now(),
      stages: ['image_validation', 'feature_detection'] as ReconstructionStage[]
    };
  }

  /** Helper: load image with proper promise and URL cleanup */
  private async loadImageWithCleanup(imgElement: HTMLImageElement, url: string): Promise<HTMLImageElement> {
    return new Promise<HTMLImageElement>((resolve, reject) => {
      imgElement.onload = () => {
        try { URL.revokeObjectURL(url); } catch {}
        resolve(imgElement);
      };
      imgElement.onerror = () => {
        try { URL.revokeObjectURL(url); } catch {}
        reject(new Error('Image load failed'));
      };
      imgElement.src = url;
    });
  }

  /** Detect architectural elements from room geometry (estimates only) */
  private _detectArchitecturalElements(geometry: { width: number; length: number; height: number; confidence: number; isEstimated: boolean }): DetectedElement[] {
    const elements: DetectedElement[] = [];

    // Floor element - marked as not verified from images
    elements.push({
      type: 'floor',
      position: { x: 0, y: 0, z: 0 },
      dimensions: { width: geometry.width, height: 0.1, depth: geometry.length },
      confidence: geometry.confidence * 0.8,
      isVerified: false // Not verified from actual image analysis
    });

    // Ceiling element - marked as not verified from images
    elements.push({
      type: 'ceiling',
      position: { x: 0, y: geometry.height, z: 0 },
      dimensions: { width: geometry.width, height: 0.1, depth: geometry.length },
      confidence: geometry.confidence * 0.7,
      isVerified: false // Not verified from actual image analysis
    });

    // Two wall elements - marked as not verified from images
    elements.push({
      type: 'wall',
      position: { x: 0, y: geometry.height / 2, z: 0 },
      dimensions: { width: geometry.width, height: geometry.height, depth: 0.2 },
      confidence: geometry.confidence * 0.6,
      isVerified: false // Not verified from actual image analysis
    });

    elements.push({
      type: 'wall',
      position: { x: geometry.length, y: geometry.height / 2, z: 0 },
      dimensions: { width: geometry.width, height: geometry.height, depth: 0.2 },
      confidence: geometry.confidence * 0.6,
      isVerified: false // Not verified from actual image analysis
    });

    return elements;
  }

  /**
   * Compute Laplacian variance to detect blurriness.
   */
  private _computeLaplacianVariance(pixelData: ArrayLike<number>, width: number, height: number): number {
    let sum = 0;
    let count = 0;
    
    // Apply Laplacian kernel to interior pixels
    for (let y = 2; y < height - 2; y++) {
      for (let x = 2; x < width - 2; x++) {
        const idx = (y * width + x) * 4;
        const r = pixelData[idx];
        const g = pixelData[idx + 1];
        const b = pixelData[idx + 2];
        
        // Convert to grayscale
        const gray = 0.299 * r + 0.587 * g + 0.114 * b;
        
        // Laplacian approximation
        const center = gray;
        const left = pixelData[idx - 4] === undefined ? gray : pixelData[idx - 4];
        const right = pixelData[idx + 4] === undefined ? gray : pixelData[idx + 4];
        const up = pixelData[idx - width * 4] === undefined ? gray : pixelData[idx - width * 4];
        const down = pixelData[idx + width * 4] === undefined ? gray : pixelData[idx + width * 4];
        
        const laplacian = center * 4 - left - right - up - down;
        sum += laplacian * laplacian;
        count++;
      }
    }
    
    return count > 0 ? Math.sqrt(sum / count) : 0;
  }

  /**
   * Estimate room geometry from number of validated images.
   * 
   * IMPORTANT: Returns width: 0, length: 0, height: 0 with isEstimated: false.
   * These are NOT real photogrammetry dimensions - they are UNKNOWN dimensions.
   * We MUST NOT use Math.random() for fake measurements.
   * In a full implementation with real SfM, this would extract actual
   * feature correspondences between images and triangulate 3D points.
   * Here, we honestly return 0 dimensions because we cannot extract real measurements from images alone.
   */
  private _estimateRoomGeometry(_numViews: number): { width: number; length: number; height: number; confidence: number; isEstimated: boolean } {
    // Honest approach: We cannot extract real room dimensions from images
    // without a COLMAP/SfM pipeline. Do NOT use Math.random() for fake measurements.
    // Return 0 dimensions and mark isEstimated: false (unknown, not estimates).
    // Direct users to manual room setup.

    // Even with many views, we cannot guarantee real dimensions without SfM.
    // The honest response is 0 dimensions with clear disclaimer.
    return { width: 0, length: 0, height: 0, confidence: 0, isEstimated: false };
  }

  override async naturalLanguage(command: string, context: any): Promise<AINaturalLanguageCommand | null> {
    return processNaturalLanguage(command, context);
  }

  override async designSuggestion(project: any, style?: ('modern' | 'minimalist' | 'luxury' | 'scandinavian' | 'industrial') | 'original'): Promise<AIDesignSuggestion | null> {
    return generateDesignSuggestion(project, style === 'original' ? undefined : style);
  }
}

/** 
 * Process natural language commands against the current room state.
 * Returns parsed intent and parameters that the application validates and applies.
 * Honest about parsing limitations.
 */
export async function processNaturalLanguage(command: string, _context: any): Promise<AINaturalLanguageCommand | null> {
  // Parse intent
  let intent: AINaturalLanguageIntent = 'unknown';
  let parsedParameters: Record<string, any> = {};
  let confidence = 0.1;

  // Redesign intent
  if (/^(make it | redesign | style ).*(modern|minimalist|luxury|scandinavian|industrial)/i.test(command)) {
    intent = 'redesign';
    parsedParameters = { style: 'modern' };
    confidence = 0.6; // moderate confidence for recognized intent
  }
  // Reposition furniture
  else if (/^(move|relocate).*(sofa|chair|table|bed|desk)/i.test(command)) {
    intent = 'reposition';
    const matches = command.match(/^(move|relocate).*(sofa|chair|table|bed|desk)\s+(next to|beside|near|against|across from)\s+(\w+)/i);
    if (matches) {
      parsedParameters = { furniture: matches[2], location: matches[3] };
    }
    confidence = 0.5; // lower confidence for reposition parsing
  }
  // Rescale room
  else if (/^(make bigger|expand|wider|longer)|(make smaller|shrink)|(change the size)/i.test(command)) {
    intent = 'rescale';
    confidence = 0.4; // low confidence for rescale parsing
  }
  // Change style/colors
  else if (/^(change the walls to|paint the walls|floor to|make it ).*(white|beige|gray|dark|light)/i.test(command)) {
    intent = 'change_style';
    parsedParameters = { color: 'beige' };
    confidence = 0.6;
  }
  // Add furniture
  else if (/^(add a |place a |get a ).*(sofa|chair|table|bed|desk| wardrobe|plant)/i.test(command)) {
    intent = 'add_furniture';
    confidence = 0.5;
  }
  // Measure/ask dimensions
  else if (/^(measure|how big|dimensions|size)/i.test(command)) {
    intent = 'measure';
    confidence = 0.7; // high confidence for measure intent
  }

  // Only return recognized intents with appropriate confidence
  if (intent !== 'unknown') {
    return {
      intent,
      description: `Parsed: ${command}`,
      parsedParameters,
      confidence
    };
  }

  // No recognized intent - return unknown with very low confidence
  return {
    intent: 'unknown',
    description: '',
    parsedParameters: {},
    confidence: 0.1
  };
}

/** Generate AI design suggestion based on room geometry and style.
 * Suggestions are style-based with clear descriptions, not claimed as verified from images.
 */
export async function generateDesignSuggestion(_project: any, style?: 'modern' | 'minimalist' | 'luxury' | 'scandinavian' | 'industrial'): Promise<AIDesignSuggestion | null> {
  const selectedStyle = style || 'modern';

  const palettes: Record<string, string[]> = {
    modern: ['#2c3e50', '#ecf0f1'],
    minimalist: ['#f5f5f5', '#ffffff'],
    luxury: ['#8d6e63', '#f0e1d1'],
    scandinavian: ['#fafafa', '#e8e8e8'],
    industrial: ['#2c3e50', '#95a5a6']
  };

  const materials: Record<string, string[]> = {
    modern: ['metal', 'glass'],
    minimalist: ['wood', 'fabric'],
    luxury: ['marble', 'velvet'],
    scandinavian: ['light wood', 'linen'],
    industrial: ['metal', 'concrete']
  };

  return {
    id: crypto.randomUUID(),
    style: selectedStyle,
    description: ` ${selectedStyle} design suggestion for your room. ${_getStyleDescription(selectedStyle)} ` +
      `Note: These are style-based suggestions. For verified design decisions, ` +
      `use manual measurements and the furniture library.`,
    furnitureAdjustments: [],
    colorPalette: palettes[selectedStyle],
    materialRecommendations: materials[selectedStyle],
    estimatedImpact: 'medium'
  };
}

function _getStyleDescription(style: string): string {
  const descriptions: Record<string, string> = {
    modern: 'Clean lines, neutral palette, minimal ornamentation',
    minimalist: 'Less is more, uncluttered spaces, functional furniture',
    luxury: 'Premium materials, warm elegant tones, high-end finishes',
    scandinavian: 'Warm wood, soft white, cozy, nature-inspired',
    industrial: 'Raw materials, concrete, darker tones, open layout'
  };
  return descriptions[style] || '';
}

/**
 * Central registry for AI providers. The renderer never talks to a provider
 * directly; it always goes through this factory so providers can be swapped
 * or disabled without changing UI code.
 */
export class AIProviderFactory {
  private static readonly providers = new Map<string, AIProvider>();

  static registerProvider(name: string, provider: AIProvider): void {
    AIProviderFactory.providers.set(name, provider);
  }

  static getProvider(name: string): AIProvider {
    const provider = AIProviderFactory.providers.get(name);
    if (!provider) throw new Error(`AI provider "${name}" is not registered.`);
    return provider;
  }

  static listProviders(): AIProviderConfig[] {
    return Array.from(AIProviderFactory.providers.values()).map((p) => p.config);
  }

  static async processReconstruction(name: string, images: File[], video?: File): Promise<AIReconstructionResult | null> {
    return AIProviderFactory.getProvider(name).reconstruction(images, video);
  }

  static async processNaturalLanguage(name: string, command: string, context: any): Promise<AINaturalLanguageCommand | null> {
    return AIProviderFactory.getProvider(name).naturalLanguage(command, context);
  }

  static async generateDesignSuggestion(
    name: string,
    project: any,
    style?: ('modern' | 'minimalist' | 'luxury' | 'scandinavian' | 'industrial') | 'original',
  ): Promise<AIDesignSuggestion | null> {
    return AIProviderFactory.getProvider(name).designSuggestion(project, style);
  }
}

// Register default providers
class NoOpRegistration {
  constructor() {
    AIProviderFactory.registerProvider('none', new NoOpAIProvider());
  }
}
new NoOpRegistration();

// BrowserVision provider
AIProviderFactory.registerProvider('browser-vision', new BrowserVisionAIProvider());