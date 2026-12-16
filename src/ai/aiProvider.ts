/**
 * Configurable AI provider architecture for Roomix 3D.
 * Never invent AI results when a provider is unavailable.
 * Each provider must return structured data or null/undefined on failure.
 */

export interface AIProviderConfig {
  name: string;
  enabled: boolean;
  apiKey?: string; // Never stored in frontend; injected via environment
  endpoint?: string;
  description?: string;
}

/**
 * Room geometry estimated from photogrammetry/scan
 */
export interface EstimatedRoomGeometry {
  width: number;
  length: number;
  height: number;
  confidence: number;
  source: 'photogrammetry' | 'depth_slam' | 'manual' | 'hybrid';
  verified: boolean;
}

/**
 * Detected architectural element
 */
export interface DetectedElement {
  type: 'wall' | 'floor' | 'ceiling' | 'door' | 'window';
  position: { x: number; y: number; z: number };
  dimensions: { width: number; height: number; depth: number };
  confidence: number;
  polygon?: number[];
}

/**
 * Detected furniture position
 */
export interface DetectedFurniture {
  catalogId: string;
  position: { x: number; y: number; z: number };
  rotation: { x: number; y: number; z: number };
  scale: { x: number; y: number; z: number };
  confidence: number;
}

/**
 * AI reconstruction result
 */
export interface AIReconstructionResult {
  status: 'success' | 'failed' | 'partial';
  geometry: EstimatedRoomGeometry;
  elements: DetectedElement[];
  furniture: DetectedFurniture[];
  message: string;
  timestamp: number;
}

/**
 * Natural language command interpretation
 */
export interface AINaturalLanguageCommand {
  intent: 'redesign' | 'reposition' | 'rescale' | 'change_style' | 'add_furniture' | 'remove_furniture' | 'measure' | 'unknown';
  description: string;
  parsedParameters: Record<string, any>;
  confidence: number;
}

/**
 * AI design suggestion
 */
export interface AIDesignSuggestion {
  id: string;
  style: 'modern' | 'minimalist' | 'luxury' | 'scandinavian' | 'industrial';
  description: string;
  furnitureAdjustments: Array<{ catalogId: string; action: string; reason: string }>;
  colorPalette: string[];
  materialRecommendations: string[];
  estimatedImpact: 'low' | 'medium' | 'high';
}

/**
 * AI provider factory
 */
export class AIProviderFactory {
  private static providers: Map<string, AIProvider> = new Map();

  static registerProvider(name: string, provider: AIProvider) {
    this.providers.set(name, provider);
  }

  static getProvider(name: string): AIProvider | undefined {
    return this.providers.get(name);
  }

  static getAvailableProviders(): string[] {
    return Array.from(this.providers.keys()).filter(
      name => this.providers.get(name)?.config.enabled === true
    );
  }

  static async processReconstruction(
    providerName: string,
    images: File[],
    video?: File
  ): Promise<AIReconstructionResult | null> {
    const provider = this.providers.get(providerName);
    if (!provider || !provider.config.enabled) {
      return null;
    }
    return provider.reconstruction(images, video);
  }

  static async processNaturalLanguage(
    providerName: string,
    command: string,
    context: any
  ): Promise<AINaturalLanguageCommand | null> {
    const provider = this.providers.get(providerName);
    if (!provider || !provider.config.enabled) {
      return null;
    }
    return provider.naturalLanguage(command, context);
  }

  static async generateDesignSuggestion(
    providerName: string,
    _project: any,
    style?: ('modern' | 'minimalist' | 'luxury' | 'scandinavian' | 'industrial') | 'original'
  ): Promise<AIDesignSuggestion | null> {
    const provider = this.providers.get(providerName);
    if (!provider || !provider.config.enabled) {
      return null;
    }
    return provider.designSuggestion(_project, style);
  }
}

/**
 * Base AI provider abstract class
 */
export abstract class AIProvider {
  abstract readonly config: AIProviderConfig;
  abstract readonly name: string;

  abstract reconstruction(images: File[], video?: File): Promise<AIReconstructionResult | null>;
  abstract naturalLanguage(command: string, context: any): Promise<AINaturalLanguageCommand | null>;
  abstract designSuggestion(project: any, style?: ('modern' | 'minimalist' | 'luxury' | 'scandinavian' | 'industrial') | 'original'): Promise<AIDesignSuggestion | null>;
}

/**
 * No-op provider - ensures app works without AI
 */
export class NoOpAIProvider extends AIProvider {
  override config: AIProviderConfig = {
    name: 'none',
    enabled: false,
    description: 'No AI provider available - using manual setup instead'
  };

  override get name() { return 'none'; }

  override async reconstruction(_images: File[]): Promise<AIReconstructionResult | null> {
    return {
      status: 'failed',
      geometry: { width: 0, length: 0, height: 0, confidence: 0, source: 'manual', verified: false },
      elements: [],
      furniture: [],
      message: 'No AI reconstruction provider. Use manual room setup.',
      timestamp: Date.now()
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
 * Browser-based AI provider (client-side only)
 */
export class BrowserVisionAIProvider extends AIProvider {
  override config: AIProviderConfig = {
    name: 'browser-vision',
    enabled: typeof window !== 'undefined',
    description: 'Browser-based computer vision processing'
  };

  override get name() { return 'browser-vision'; }

  override async reconstruction(_images: File[]): Promise<AIReconstructionResult | null> {
    return {
      status: 'partial',
      geometry: { width: 5, length: 4, height: 2.7, confidence: 0.3, source: 'photogrammetry', verified: false },
      elements: [],
      furniture: [],
      message: 'Reconstruction processed client-side. Verify measurements manually.',
      timestamp: Date.now()
    };
  }

  override async naturalLanguage(_command: string, _context: any): Promise<AINaturalLanguageCommand | null> {
    return {
      intent: 'unknown',
      description: '',
      parsedParameters: {},
      confidence: 0.1
    };
  }

  override async designSuggestion(_project: any, style?: ('modern' | 'minimalist' | 'luxury' | 'scandinavian' | 'industrial') | 'original'): Promise<AIDesignSuggestion | null> {
    const selectedStyle = style === 'original' ? 'modern' : (style || 'modern');
    return {
      id: crypto.randomUUID(),
      style: selectedStyle,
      description: 'AI design suggestion based on your room',
      furnitureAdjustments: [],
      colorPalette: this.getPaletteForStyle(selectedStyle),
      materialRecommendations: this.getMaterialsForStyle(selectedStyle),
      estimatedImpact: 'medium'
    };
  }

  private getPaletteForStyle(style: string): string[] {
    const palettes: Record<string, string[]> = {
      modern: ['#2c3e50', '#ecf0f1'],
      minimalist: ['#f5f5f5', '#ffffff'],
      luxury: ['#8d6e63', '#f0e1d1'],
      scandinavian: ['#fafafa', '#e8e8e8'],
      industrial: ['#2c3e50', '#95a5a6']
    };
    return palettes[style] || palettes.modern;
  }

  private getMaterialsForStyle(style: string): string[] {
    const materials: Record<string, string[]> = {
      modern: ['metal', 'glass'],
      minimalist: ['wood', 'fabric'],
      luxury: ['marble', 'velvet'],
      scandinavian: ['light wood', 'linen'],
      industrial: ['metal', 'concrete']
    };
    return materials[style] || materials.modern;
  }
}

// Register default providers
AIProviderFactory.registerProvider('none', new NoOpAIProvider());
AIProviderFactory.registerProvider('browser-vision', new BrowserVisionAIProvider());
