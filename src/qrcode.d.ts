declare module 'qrcode' {
  export interface QRCodeToDataURLOptions {
    errorCorrectionLevel?: 'L' | 'M' | 'Q' | 'H';
    type?: 'image/png';
    width?: number;
    margin?: number;
    color?: { dark?: string; light?: string };
  }

  interface QRCodeStatic {
    toDataURL(text: string, options?: QRCodeToDataURLOptions): Promise<string>;
  }

  const QRCode: QRCodeStatic;
  export default QRCode;
}

interface PairingSessionInfo {
  id: string;
  token: string;
  url: string;
  expiresAt: number;
}

interface PairingStatusInfo {
  count: number;
  approved: boolean;
  expired: boolean;
  expiresAt?: number;
}

interface ElectronDesktopApi {
  getSystemInfo?: () => Promise<{ platform: string; version: string; nodeVersion: string }>;
  selectFolder?: () => Promise<string[]>;
  saveFile?: () => Promise<string | null>;
  minimizeWindow?: () => Promise<void>;
  maximizeWindow?: () => Promise<void>;
  closeWindow?: () => Promise<void>;
  startPairing?: () => Promise<PairingSessionInfo>;
  getPairingStatus?: (id: string, token: string) => Promise<PairingStatusInfo>;
  approvePairing?: (id: string, token: string) => Promise<Array<{ name: string; mime: string; size: number; dataUrl: string }>>;
  stopPairing?: (id?: string) => Promise<void>;
}

interface Window {
  electron?: ElectronDesktopApi;
}
