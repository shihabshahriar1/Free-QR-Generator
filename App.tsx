
import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { QRCodeCanvas } from 'qrcode.react';
import Barcode from 'react-barcode';
import { QRType, QRConfig, GeneratorMode, BarcodeConfig, BarcodeFormat } from './types';
import { Icons } from './components/Icon';
import InputSection from './components/InputSection';
import CustomizationPanel from './components/CustomizationPanel';
import { analyzeInput } from './services/geminiService';

const App: React.FC = () => {
  const [mode, setMode] = useState<GeneratorMode>(GeneratorMode.QR);
  const [activeType, setActiveType] = useState<QRType>(QRType.URL);
  const [inputData, setInputData] = useState<Record<string, string>>({ url: 'https://example.com' });
  
  const [qrConfig, setQrConfig] = useState<QRConfig>({
    value: 'https://example.com',
    size: 512,
    fgColor: '#000000',
    bgColor: '#ffffff',
    level: 'M',
    includeMargin: true,
  });

  const [barcodeConfig, setBarcodeConfig] = useState<BarcodeConfig>({
    format: 'CODE128',
    width: 2,
    height: 100,
    displayValue: true,
    fontSize: 20,
    background: '#ffffff',
    lineColor: '#000000',
  });

  const [aiAnalyzing, setAiAnalyzing] = useState(false);
  const [smartInput, setSmartInput] = useState('');
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const previewRef = useRef<HTMLDivElement>(null);

  const generateQRValue = useCallback(() => {
    switch (activeType) {
      case QRType.URL: return inputData.url || '';
      case QRType.TEXT: return inputData.text || '';
      case QRType.PHONE: return `tel:${inputData.phone}`;
      case QRType.SMS: return `smsto:${inputData.phone}:${inputData.text}`;
      case QRType.EMAIL: return `mailto:${inputData.email}?subject=${encodeURIComponent(inputData.subject || '')}&body=${encodeURIComponent(inputData.body || '')}`;
      case QRType.WIFI: return `WIFI:S:${inputData.ssid};T:${inputData.encryption || 'WPA'};P:${inputData.password};;`;
      case QRType.V_CARD: return `BEGIN:VCARD\nVERSION:3.0\nN:${inputData.lastName};${inputData.firstName}\nFN:${inputData.firstName} ${inputData.lastName}\nORG:${inputData.org}\nEMAIL:${inputData.email}\nTEL:${inputData.phone}\nEND:VCARD`;
      case QRType.EVENT: return `BEGIN:VEVENT\nSUMMARY:${inputData.title}\nLOCATION:${inputData.location}\nDTSTART:${inputData.date?.replace(/[-:]/g, '')}\nEND:VEVENT`;
      default: return '';
    }
  }, [activeType, inputData]);

  useEffect(() => {
    const newVal = generateQRValue();
    setQrConfig(prev => ({ ...prev, value: newVal }));
  }, [generateQRValue]);

  // Barcode Validation Logic
  const barcodeValidationError = useMemo(() => {
    if (mode !== GeneratorMode.BARCODE) return null;
    const val = inputData.text || '';
    if (!val) return "Please enter data for the barcode.";

    switch (barcodeConfig.format) {
      case 'EAN13':
        if (!/^\d{12,13}$/.test(val)) return "EAN-13 requires exactly 12 or 13 digits.";
        break;
      case 'UPC':
        if (!/^\d{11,12}$/.test(val)) return "UPC-A requires exactly 11 or 12 digits.";
        break;
      case 'ITF14':
        if (!/^\d{14}$/.test(val)) return "ITF-14 requires exactly 14 digits.";
        break;
      case 'Pharmacode':
        const num = parseInt(val);
        if (isNaN(num) || num < 3 || num > 131070) return "Pharmacode requires a number between 3 and 131070.";
        break;
      case 'CODE128':
        if (!/^[\x00-\x7F]*$/.test(val)) return "Code 128 requires standard ASCII characters.";
        break;
    }
    return null;
  }, [mode, inputData.text, barcodeConfig.format]);

  const runAiAnalysis = async () => {
    if (!smartInput.trim()) return;
    setAiAnalyzing(true);
    const result = await analyzeInput(smartInput);
    
    const isLikelyBarcode = /^\d{8,14}$/.test(smartInput) || (result.detectedType === QRType.TEXT && smartInput.length < 20);
    
    setActiveType(result.detectedType);
    setInputData(result.parsedData);
    setSuggestions([
      ...result.suggestions,
      isLikelyBarcode ? "💡 This input might be better suited for a Barcode (EAN/UPC)." : "💡 QR codes are ideal for this rich data type."
    ]);
    setAiAnalyzing(false);
  };

  const handleDownload = () => {
    if (mode === GeneratorMode.BARCODE && barcodeValidationError) return;
    
    const element = previewRef.current?.querySelector('canvas, svg');
    if (!element) return;
    
    if (element.tagName.toLowerCase() === 'canvas') {
      const url = (element as HTMLCanvasElement).toDataURL('image/png');
      const link = document.createElement('a');
      link.href = url;
      link.download = `FreeGen-QR-${Date.now()}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } else {
      // SVG to PNG conversion for Barcode to ensure device compatibility
      const svg = element as unknown as SVGSVGElement;
      const svgData = new XMLSerializer().serializeToString(svg);
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      const img = new Image();
      
      const svgSize = svg.getBoundingClientRect();
      // Increase resolution for clarity
      const scale = 2;
      canvas.width = svgSize.width * scale;
      canvas.height = svgSize.height * scale;
      
      const svgBlob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(svgBlob);
      
      img.onload = () => {
        if (ctx) {
          // Fill background to prevent transparency issues
          ctx.fillStyle = barcodeConfig.background || '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          const pngUrl = canvas.toDataURL('image/png');
          const link = document.createElement('a');
          link.href = pngUrl;
          link.download = `FreeGen-Barcode-${Date.now()}.png`;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          URL.revokeObjectURL(url);
        }
      };
      img.src = url;
    }
  };

  const isScannable = qrConfig.value.length < 500 || qrConfig.level === 'H';

  return (
    <div className="min-h-screen flex flex-col md:flex-row">
      <aside className="w-full md:w-80 bg-slate-900 text-white flex flex-col shrink-0 sticky top-0 h-auto md:h-screen z-10 overflow-hidden">
        <div className="p-6 flex items-center gap-3 border-b border-slate-800">
          <div className="bg-indigo-600 p-2 rounded-lg">
            <Icons.Layout className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight">Free QR Generator</h1>
            <p className="text-[10px] text-slate-400 uppercase font-semibold">Free & Fast Tools</p>
          </div>
        </div>

        <div className="p-4 bg-slate-800/50">
          <div className="flex bg-slate-950 p-1 rounded-lg">
            <button 
              onClick={() => setMode(GeneratorMode.QR)}
              className={`flex-1 flex items-center justify-center gap-2 py-2 text-xs font-bold rounded-md transition-all ${mode === GeneratorMode.QR ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-500 hover:text-slate-300'}`}
            >
              <Icons.Layout className="w-3.5 h-3.5" />
              QR Code
            </button>
            <button 
              onClick={() => setMode(GeneratorMode.BARCODE)}
              className={`flex-1 flex items-center justify-center gap-2 py-2 text-xs font-bold rounded-md transition-all ${mode === GeneratorMode.BARCODE ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-500 hover:text-slate-300'}`}
            >
              <Icons.Barcode className="w-3.5 h-3.5" />
              Barcode
            </button>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto p-4 space-y-1">
          {mode === GeneratorMode.QR ? (
            <>
              <p className="px-2 pb-2 text-[10px] font-bold text-slate-500 uppercase tracking-widest">QR Data Categories</p>
              {Object.values(QRType).map(type => (
                <button
                  key={type}
                  onClick={() => setActiveType(type)}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all ${activeType === type ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-400 hover:text-white hover:bg-slate-800'}`}
                >
                  {React.createElement(Icons[type], { className: "w-5 h-5" })}
                  <span className="text-sm font-medium">{type.replace('_', ' ')}</span>
                </button>
              ))}
            </>
          ) : (
            <div className="p-2 space-y-4">
               <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Barcode Mode Active</p>
               <div className="bg-slate-800/50 p-4 rounded-xl border border-slate-700">
                  <Icons.Barcode className="w-8 h-8 text-indigo-400 mb-2 mx-auto" />
                  <p className="text-xs text-center text-slate-300">Standard 1D symbology is applied. Ensure data matches format constraints.</p>
               </div>
            </div>
          )}
        </nav>

        <div className="p-4 bg-slate-950/50 border-t border-slate-800">
          <div className="flex items-center gap-2 mb-2">
            <Icons.AI className="w-4 h-4 text-indigo-400" />
            <span className="text-xs font-semibold text-indigo-400">Smart Input Analysis</span>
          </div>
          <textarea
            placeholder="Paste text, URL or data..."
            value={smartInput}
            onChange={(e) => setSmartInput(e.target.value)}
            className="w-full bg-slate-800 border-none rounded-lg p-3 text-xs text-slate-200 placeholder:text-slate-500 h-20 mb-2 outline-none"
          />
          <button
            onClick={runAiAnalysis}
            disabled={aiAnalyzing || !smartInput}
            className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-2 transition-colors"
          >
            {aiAnalyzing ? <Icons.Refresh className="w-4 h-4 animate-spin" /> : <Icons.AI className="w-4 h-4" />}
            {aiAnalyzing ? 'Analyzing...' : 'Auto-Fill Fields'}
          </button>
        </div>
      </aside>

      <main className="flex-1 flex flex-col bg-slate-50 overflow-y-auto">
        <div className="max-w-6xl mx-auto w-full p-6 md:p-10 grid grid-cols-1 lg:grid-cols-12 gap-10">
          
          <div className="lg:col-span-7 space-y-8">
            <header>
              <h2 className="text-2xl font-bold text-slate-900 flex items-center gap-3">
                {mode === GeneratorMode.QR ? React.createElement(Icons[activeType], { className: "w-7 h-7 text-indigo-600" }) : <Icons.Barcode className="w-7 h-7 text-indigo-600" />}
                {mode === GeneratorMode.QR ? `QR: ${activeType.replace('_', ' ')}` : "1D Barcode Generator"}
              </h2>
              <p className="text-slate-500 text-sm mt-1">Configure your content and appearance below.</p>
            </header>

            <div className="bg-white border border-slate-200 rounded-2xl p-8 shadow-sm">
              {mode === GeneratorMode.QR ? (
                <InputSection type={activeType} data={inputData} onChange={(f, v) => setInputData(prev => ({ ...prev, [f]: v }))} />
              ) : (
                <div className="space-y-4">
                  <label className="block text-sm font-bold text-slate-700">Barcode Data</label>
                  <div className="relative">
                    <input 
                      type="text" 
                      value={inputData.text || ''} 
                      onChange={(e) => setInputData({ text: e.target.value })}
                      placeholder="Enter alphanumeric barcode data..."
                      className={`w-full px-4 py-3 border rounded-xl focus:ring-2 outline-none transition-all ${barcodeValidationError ? 'border-red-300 focus:ring-red-500' : 'border-slate-200 focus:ring-indigo-500'}`}
                    />
                    {barcodeValidationError && (
                      <p className="mt-2 text-xs text-red-500 flex items-center gap-1">
                        <Icons.Warning className="w-3 h-3" />
                        {barcodeValidationError}
                      </p>
                    )}
                  </div>
                  <p className="text-[10px] text-slate-400">
                    {barcodeConfig.format === 'EAN13' ? 'EAN-13 requires 12 or 13 digits.' : 
                     barcodeConfig.format === 'UPC' ? 'UPC requires 11 or 12 digits.' : 
                     barcodeConfig.format === 'ITF14' ? 'ITF-14 requires 14 digits.' :
                     'Most other formats accept variable alphanumeric lengths.'}
                  </p>
                </div>
              )}
            </div>

            <CustomizationPanel 
              mode={mode} 
              qrConfig={qrConfig} 
              barcodeConfig={barcodeConfig}
              onQrChange={(cfg) => setQrConfig(prev => ({ ...prev, ...cfg }))}
              onBarcodeChange={(cfg) => setBarcodeConfig(prev => ({ ...prev, ...cfg }))}
            />
          </div>

          <div className="lg:col-span-5 flex flex-col gap-6">
            <div className="sticky top-8 space-y-6">
              <div className="bg-white border border-slate-200 rounded-2xl p-8 shadow-md flex flex-col items-center justify-center min-h-[450px]">
                <div className="mb-6 text-center">
                  <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">Output Preview</h3>
                  {mode === GeneratorMode.QR && (
                    <div className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold ${isScannable ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'}`}>
                      {isScannable ? <Icons.Check className="w-3.5 h-3.5" /> : <Icons.Warning className="w-3.5 h-3.5" />}
                      {isScannable ? 'High Scannability' : 'Complex Pattern'}
                    </div>
                  )}
                  {mode === GeneratorMode.BARCODE && (
                     <div className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold ${!barcodeValidationError ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                      {!barcodeValidationError ? <Icons.Check className="w-3.5 h-3.5" /> : <Icons.Warning className="w-3.5 h-3.5" />}
                      {!barcodeValidationError ? 'Valid Format' : 'Invalid Format'}
                    </div>
                  )}
                </div>

                <div 
                  ref={previewRef}
                  className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex items-center justify-center min-h-[200px] w-full"
                >
                  {mode === GeneratorMode.QR ? (
                    <QRCodeCanvas
                      value={qrConfig.value || ' '}
                      size={280}
                      level={qrConfig.level}
                      fgColor={qrConfig.fgColor}
                      bgColor={qrConfig.bgColor}
                      includeMargin={qrConfig.includeMargin}
                      imageSettings={qrConfig.imageSettings}
                    />
                  ) : (
                    <div className="overflow-x-auto max-w-full flex items-center justify-center">
                      {!barcodeValidationError ? (
                        <Barcode 
                          value={inputData.text || 'FREEGEN'} 
                          format={barcodeConfig.format}
                          width={barcodeConfig.width}
                          height={barcodeConfig.height}
                          displayValue={barcodeConfig.displayValue}
                          fontSize={barcodeConfig.fontSize}
                          background={barcodeConfig.background}
                          lineColor={barcodeConfig.lineColor}
                        />
                      ) : (
                        <div className="text-center p-8 bg-slate-50 border-2 border-dashed border-slate-200 rounded-xl max-w-xs">
                          <Icons.Warning className="w-8 h-8 text-amber-400 mx-auto mb-3" />
                          <p className="text-sm font-medium text-slate-600 mb-1">Preview Unavailable</p>
                          <p className="text-xs text-slate-400">{barcodeValidationError}</p>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <p className="mt-8 text-[11px] text-slate-400 text-center max-w-xs leading-relaxed">
                  High-compatibility raster output enabled. Your {mode === GeneratorMode.QR ? 'QR code' : 'Barcode'} is optimized for instant scan & print.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4">
                <button
                  onClick={handleDownload}
                  disabled={mode === GeneratorMode.BARCODE && !!barcodeValidationError}
                  className="flex flex-col items-center justify-center p-6 bg-indigo-600 border border-indigo-500 rounded-2xl hover:bg-indigo-700 shadow-lg shadow-indigo-200 transition-all group disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Icons.Download className="w-8 h-8 text-white mb-2" />
                  <span className="text-lg font-bold text-white">Save Image</span>
                  <span className="text-xs text-indigo-200">Export high-quality PNG</span>
                </button>
              </div>

              <div className="p-5 bg-slate-900 rounded-2xl text-slate-300 text-xs">
                <h4 className="text-white font-bold mb-2 flex items-center gap-2">
                  <Icons.Check className="w-4 h-4 text-green-400" />
                  Device Compatibility
                </h4>
                <p className="leading-relaxed">
                  Exporting as PNG ensures your files open correctly on Android, iOS, and Windows without requiring specific design software.
                </p>
              </div>
            </div>
          </div>

        </div>
      </main>
    </div>
  );
};

export default App;
