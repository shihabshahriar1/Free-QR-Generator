
import React from 'react';
import { QRConfig, ErrorCorrectionLevel, GeneratorMode, BarcodeConfig, BarcodeFormat } from '../types';
import { Icons } from './Icon';

interface CustomizationPanelProps {
  mode: GeneratorMode;
  qrConfig: QRConfig;
  barcodeConfig: BarcodeConfig;
  onQrChange: (newConfig: Partial<QRConfig>) => void;
  onBarcodeChange: (newConfig: Partial<BarcodeConfig>) => void;
}

const CustomizationPanel: React.FC<CustomizationPanelProps> = ({ mode, qrConfig, barcodeConfig, onQrChange, onBarcodeChange }) => {
  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (readerEvent) => {
        const src = readerEvent.target?.result as string;
        onQrChange({
          imageSettings: {
            src,
            width: qrConfig.size * 0.2,
            height: qrConfig.size * 0.2,
            excavate: true
          }
        });
      };
      reader.readAsDataURL(file);
    }
  };

  if (mode === GeneratorMode.QR) {
    return (
      <div className="p-6 bg-white border border-slate-200 rounded-xl shadow-sm space-y-6">
        <div className="flex items-center gap-2 mb-4">
          <Icons.Settings className="w-5 h-5 text-indigo-600" />
          <h3 className="text-lg font-semibold text-slate-900">QR Customization</h3>
        </div>

        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Foreground</label>
              <div className="flex items-center gap-2 border border-slate-200 p-2 rounded-lg">
                <input type="color" value={qrConfig.fgColor} onChange={(e) => onQrChange({ fgColor: e.target.value })} className="w-8 h-8 rounded cursor-pointer" />
                <span className="text-sm font-mono">{qrConfig.fgColor.toUpperCase()}</span>
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Background</label>
              <div className="flex items-center gap-2 border border-slate-200 p-2 rounded-lg">
                <input type="color" value={qrConfig.bgColor} onChange={(e) => onQrChange({ bgColor: e.target.value })} className="w-8 h-8 rounded cursor-pointer" />
                <span className="text-sm font-mono">{qrConfig.bgColor.toUpperCase()}</span>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Error Correction</label>
            <div className="flex gap-1 p-1 bg-slate-100 rounded-lg">
              {(['L', 'M', 'Q', 'H'] as ErrorCorrectionLevel[]).map(lvl => (
                <button key={lvl} onClick={() => onQrChange({ level: lvl })} className={`flex-1 py-1 text-xs font-bold rounded ${qrConfig.level === lvl ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>{lvl}</button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Logo Overlay</label>
            <div className="flex items-center gap-2">
              <label className="flex-1 flex items-center justify-center gap-2 py-2 border-2 border-dashed border-slate-200 rounded-lg cursor-pointer hover:bg-slate-50 transition-colors">
                <Icons.Image className="w-4 h-4 text-slate-400" />
                <span className="text-sm text-slate-600">Upload Image</span>
                <input type="file" className="hidden" accept="image/*" onChange={handleLogoUpload} />
              </label>
              {qrConfig.imageSettings && (
                <button onClick={() => onQrChange({ imageSettings: undefined })} className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors"><Icons.Delete className="w-5 h-5" /></button>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 bg-white border border-slate-200 rounded-xl shadow-sm space-y-6">
      <div className="flex items-center gap-2 mb-4">
        <Icons.Barcode className="w-5 h-5 text-indigo-600" />
        <h3 className="text-lg font-semibold text-slate-900">Barcode Settings</h3>
      </div>

      <div className="space-y-4">
        <div>
          <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Format</label>
          <select 
            value={barcodeConfig.format} 
            onChange={(e) => onBarcodeChange({ format: e.target.value as BarcodeFormat })}
            className="w-full px-4 py-2 border border-slate-200 rounded-lg outline-none"
          >
            <option value="CODE128">Code 128 (Standard)</option>
            <option value="EAN13">EAN-13 (Retail)</option>
            <option value="UPC">UPC-A (US Retail)</option>
            <option value="ITF14">ITF-14 (Logistics)</option>
            <option value="MSI">MSI Plessey</option>
            <option value="Pharmacode">Pharmacode</option>
          </select>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Bar Width: {barcodeConfig.width}</label>
            <input type="range" min="1" max="4" step="1" value={barcodeConfig.width} onChange={(e) => onBarcodeChange({ width: parseInt(e.target.value) })} className="w-full accent-indigo-600" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Height: {barcodeConfig.height}</label>
            <input type="range" min="30" max="150" step="10" value={barcodeConfig.height} onChange={(e) => onBarcodeChange({ height: parseInt(e.target.value) })} className="w-full accent-indigo-600" />
          </div>
        </div>

        <div className="flex items-center gap-4">
          <label className="flex items-center gap-2 cursor-pointer group">
            <input type="checkbox" checked={barcodeConfig.displayValue} onChange={(e) => onBarcodeChange({ displayValue: e.target.checked })} className="w-4 h-4 rounded text-indigo-600" />
            <span className="text-sm text-slate-600">Show Text Label</span>
          </label>
        </div>
      </div>
    </div>
  );
};

export default CustomizationPanel;
