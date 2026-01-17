
export enum QRType {
  URL = 'URL',
  TEXT = 'TEXT',
  V_CARD = 'V_CARD',
  WIFI = 'WIFI',
  SMS = 'SMS',
  EMAIL = 'EMAIL',
  PHONE = 'PHONE',
  EVENT = 'EVENT',
  LOCATION = 'LOCATION'
}

export enum GeneratorMode {
  QR = 'QR',
  BARCODE = 'BARCODE'
}

export type BarcodeFormat = 'CODE128' | 'EAN13' | 'UPC' | 'ITF14' | 'MSI' | 'Pharmacode';

export type ErrorCorrectionLevel = 'L' | 'M' | 'Q' | 'H';

export interface QRConfig {
  value: string;
  size: number;
  fgColor: string;
  bgColor: string;
  level: ErrorCorrectionLevel;
  includeMargin: boolean;
  imageSettings?: {
    src: string;
    x?: number;
    y?: number;
    height: number;
    width: number;
    excavate: boolean;
  };
}

export interface BarcodeConfig {
  format: BarcodeFormat;
  width: number;
  height: number;
  displayValue: boolean;
  fontSize: number;
  background: string;
  lineColor: string;
}

export interface QRInputData {
  type: QRType;
  fields: Record<string, string>;
}
