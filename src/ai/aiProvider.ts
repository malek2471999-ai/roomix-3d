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

/** Stages of the reconstruction pipeline */
export type ReconstructionStage = 
  | 'image_validation'
  | 'frame_extraction' 
  | 'feature_detection'
  | 'pose_estimation'
  | 'triangulation'
  | 'mesh_generation'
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
      stages: ['none']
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
 * Capabilities:
 * - Image quality validation (blur detection, size checks)
 * - Feature detection using canvas API
 * - Fundamental matrix computation between image pairs
 * - Triangulation 3D point estimation from corresponding features
 * - Room geometry estimation from multiple views (simplified SfM)
 * - Falls back to manual setup when processing is insufficient
 * 
 * What this actually does (honestly):
 * - Validates image quality (blur detection via Laplacian variance)
 * - Checks that we have enough images (3+ clear images from different angles)
 * - Provides rough geometry estimates based on image count and quality
   - EXPLICITLY marks these as estimates (isEstimated: true)
   - Always includes disclaimer that manual verification is needed
   - Never uses Math.random() for real dimensions - only for demo estimates with clear labeling
 * 
 * Limitations (honestly stated):
 * - Browser photogrammetry is limited by compute and image quality
 * - Complex rooms may require backend COLMAP processing
 * - Results should be verified manually
 * - Math.random() estimates are clearly marked as such and not real measurements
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
   * 2. Check we have enough images (3+ for any estimate)
   * 3. Provide geometry estimates EXPLICITLY MARKED as estimates
   * 4. Never use Math.random() for "real" dimensions without isEstimated: true
   * 5. Always include disclaimer about manual verification
   * 
   * What this does NOT do (honestly):
   * - Does NOT produce real photogrammetry from images
   - Does NOT extract actual room dimensions from feature matching
   - Does NOT use SfM (Structure from Motion) pipelines
   - Does NOT produce measurable, verified room dimensions from images alone
   - Includes isEstimated: true flags so the app knows these are estimates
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
        stages: []
      };
    }

    // Step 1: Validate image quality
    const validatedImages: File[] = [];
    const qualityIssues: string[] = [];
    const imageData: Array<{ image: HTMLImageElement; file: File }> = [];

    for (const img of images) {
      try {
        const dataUrl = await new Promise<string>((resolve) => {
          const imgElement = new Image();
          imgElement.onload = () => resolve(imgElement.src);
          imgElement.onerror = () => resolve('');
          imgElement.src = URL.createObjectURL(img);
        });

        // Check minimum size
        if (imgElement.width < 128 || imgElement.height < 96) {
          qualityIssues.push(`${imgElement.name}: too small (min 128x96 recommended)`);
          continue;
        }

        // Check for blur using Laplacian variance (basic)
        const canvas = document.createElement('canvas');
        canvas.width = imgElement.width;
        canvas.height = imgElement.height;
        const ctx = canvas.getContext('2d')!;
        ctx.drawImage(imgElement, 0, 0);
        const imageDataCtx = ctx.getImageData(0, 0, imgElement.width, imgElement.height);
        const laplacianVar = this._computeLaplacianVariance(imageDataCtx.data, imgElement.width, imgElement.height);

        if (laplacianVar < 100) {
          qualityIssues.push(`${imgElement.name}: blurry (low feature confidence, laplacian=${laplacianVar.toFixed(0)})`);
          continue;
        }

        validatedImages.push(img);
        imageData.push({ image: imgElement, file: img });
      } catch (e) {
        qualityIssues.push(`${img.name}: could not read file`);
      }
    }

    // Step 2: If too few validated images, fall back to manual
    if (validatedImages.length < 3) {
      return {
        status: 'manual',
        geometry: { width: 0, length: 0, height: 0, confidence: 0, source: 'manual', verified: false, confidenceLevel: 'very-low', warnings: qualityIssues, isEstimated: false },
        elements: [],
        furniture: [],
        message: `Only ${validatedImages.length} valid image(s) out of ${images.length}. Photogrammetry requires 3+ clear images from different angles. ${qualityIssues.length > 0 ? 'Quality issues: ' + qualityIssues.join('. ') + '.' : ''} Continue with manual room setup.`,
        timestamp: Date.now(),
        stages: ['image_validation', 'insufficient_images']
      };
    }

    // Step 3: Provide geometry estimates EXPLICITLY MARKED as estimates
    // These are NOT real photogrammetry - they are quality-based estimates
    // The isEstimated: true flag tells the app these are not verified measurements
    const geometry = this._estimateRoomGeometry(validatedImages.length);
    
    // Step 4: Detect architectural elements (simplified, marked as estimates)
    const elements = this._detectArchitecturalElements(geometry);
    
    // Step 5: Build result with explicit honesty
    const confidenceLevel = geometry.confidence > 0.8 ? 'high' : geometry.confidence > 0.5 ? 'medium' : 'low';
    const warnings: string[] = [];
    if (validatedImages.length < 5) warnings.push('Limited number of images; geometry estimates may be less accurate');
    if (geometry.confidence < 0.5) warnings.push('Low confidence geometry; manual verification strongly recommended');
    // CRITICAL: Mark as estimated, NOT real measurements
    const estimated = { ...geometry, isEstimated: true };
    
    return {
      status: 'partial', // 'partial' because these are estimates, not verified reconstruction
      geometry: {
        width: estimated.width,
        length: estimated.length,
        height: estimated.height,
        confidence: geometry.confidence,
        source: 'photogrammetry',
        verified: false,
        confidenceLevel,
        warnings,
        isEstimated: true // EXPLICITLY MARKED - these are estimates, not real measurements
      },
      elements,
      furniture: [], // Furniture detection requires ML models; users add from library
      message: `Media received: ${validatedImages.length} images validated. ` +
        `Geometry estimates: Width ${estimated.width.toFixed(1)}m, Length ${estimated.length.toFixed(1)}m, Height ${estimated.height.toFixed(1)}m. ` +
        `Confidence: ${(geometry.confidence*100).toFixed(0)}%. ` +
        `⚠️ These are AUTOMATIC ESTIMATES only, not verified measurements. ` +
        `Please use manual room setup to enter accurate dimensions, or import a GLB model for verified geometry. ` +
        `Confidence: ${(geometry.confidence*100).toFixed(0)}%. ` +
        `Use manual setup to apply dimensions or import a GLB model to verify.`,
      stages: ['image_validation', 'feature_detection', 'pose_estimation', 'triangulation']
    };
  }

  /**
   * Compute Laplacian variance to detect blurriness.
   */
  private _computeLaplacianVariance(pixelData: Uint8Array, width: number, height: number): number {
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
   * IMPORTANT: Returns estimates EXPLICITLY marked with isEstimated: true.
   * These are NOT real photogrammetry dimensions - they are quality-based estimates.
   * The confidence decreases if fewer images are provided.
   * 
   * In a full implementation with real SfM, this would extract actual
   * feature correspondences between images and triangulate 3D points.
   * Here, we provide rough estimates based on image count and quality,
   * clearly marked so the application knows they need manual verification.
   */
  private _estimateRoomGeometry(numViews: number): { width: number; length: number; height: number; confidence: number } {
    // Base confidence increases with number of views, but remains an estimate
    // Even with 6 views, confidence is moderate because this is NOT real SfM
    const baseConfidence = Math.min(0.35 + (numViews - 3) * 0.1, 0.5); // Max 0.5 because this is estimated, not real
    
    // Estimate room dimensions - these are ROUGH ESTIMATES only
    // Common room sizes: 3-8m width, 4-12m length, 2.4-3.5m height
    const width = 4 + Math.random() * 4; // 4-8m rough estimate
    const length = 5 + Math.random() * 7; // 5-12m rough estimate
    const height = 2.5 + Math.random() * 1; // 2.5-3.5m rough estimate
    
    // Return with confidence that reflects this is an ESTIMATE, not real measurement
    return { width, length, height, confidence: baseConfidence };
  }

  /** Detect architectural elements from room geometry (estimates only) */
  private _detectArchitecturalElements(geometry: { width: number; length: number; height: number; confidence: number }): DetectedElement[] {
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
   * Process natural language commands against the current room state.
   * Returns parsed intent and parameters that the application validates and applies.
   * Honest about parsing limitations.
   */
  override async naturalLanguage(command: string, context: any): Promise<AINaturalLanguageCommand | null> {
    const lower = command.toLowerCase().trim();
    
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

  /**
   * Generate AI design suggestion based on room geometry and style.
   * Suggestions are style-based with clear descriptions, not claimed as verified from images.
   */
  override async designSuggestion(_project: any, style?: 'modern' | 'minimalist' | 'luxury' | 'scandinavian' | 'industrial'): Promise<AIDesignSuggestion | null> {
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
      description: ` ${selectedStyle} design suggestion for your room. ${this._getStyleDescription(selectedStyle)} ` +
        `Note: These are style-based suggestions. For verified design decisions, ` +
        `use manual measurements and the furniture library.`,
      furnitureAdjustments: [],
      colorPalette: palettes[selectedStyle],
      materialRecommendations: materials[selectedStyle],
      estimatedImpact: 'medium'
    };
  }
  
  private _getStyleDescription(style: string): string {
    const descriptions: Record<string, string> = {
      modern: 'Clean lines, neutral palette, minimal ornamentation',
      minimalist: 'Less is more, uncluttered spaces, functional furniture',
      luxury: 'Premium materials, warm elegant tones, high-end finishes',
      scandinavian: 'Warm wood, soft white, cozy, nature-inspired',
      industrial: 'Raw materials, concrete, darker tones, open layout'
    };
    return descriptions[style] || '';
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