import React, { useState, useRef } from 'react';
import { Upload, X, CheckCircle, AlertCircle, Brain, Camera, FileText } from 'lucide-react';
import Tesseract from 'tesseract.js';
import { toast } from 'sonner';

interface OCRResult {
  amount?: string;
  date?: string;
  currency?: string;
  vendor?: string;
  rawText?: string;
}

interface ReceiptScannerProps {
  onOCRComplete: (result: OCRResult, imageUrl: string) => void;
}

type ScannerState = 'idle' | 'processing' | 'complete' | 'error';

export const ReceiptScanner: React.FC<ReceiptScannerProps> = ({ onOCRComplete }) => {
  const [state, setState] = useState<ScannerState>('idle');
  const [progress, setProgress] = useState(0);
  const [imageUrl, setImageUrl] = useState<string>('');
  const [ocrResult, setOcrResult] = useState<OCRResult>({});
  const [error, setError] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const normalizeDate = (value: string): string | undefined => {
    const trimmed = value.trim().replace(/,/g, '');

    // yyyy-mm-dd or yyyy/mm/dd
    let match = trimmed.match(/^(\d{4})[.\/-](\d{1,2})[.\/-](\d{1,2})$/);
    if (match) {
      const [, y, m, d] = match;
      return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
    }

    // dd-mm-yyyy or mm-dd-yyyy -> assume day-first for OCR receipts
    match = trimmed.match(/^(\d{1,2})[.\/-](\d{1,2})[.\/-](\d{2,4})$/);
    if (match) {
      let [, d, m, y] = match;
      if (y.length === 2) {
        y = `20${y}`;
      }
      return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
    }

    // 12 Jan 2026
    match = trimmed.match(/^(\d{1,2})\s+([A-Za-z]{3,9})\s+(\d{4})$/);
    if (match) {
      const [, d, monthText, y] = match;
      const monthMap: Record<string, string> = {
        jan: '01', feb: '02', mar: '03', apr: '04', may: '05', jun: '06',
        jul: '07', aug: '08', sep: '09', oct: '10', nov: '11', dec: '12'
      };
      const month = monthMap[monthText.toLowerCase().slice(0, 3)];
      if (month) {
        return `${y}-${month}-${d.padStart(2, '0')}`;
      }
    }

    // Jan 12 2026
    match = trimmed.match(/^([A-Za-z]{3,9})\s+(\d{1,2})\s+(\d{4})$/);
    if (match) {
      const [, monthText, d, y] = match;
      const monthMap: Record<string, string> = {
        jan: '01', feb: '02', mar: '03', apr: '04', may: '05', jun: '06',
        jul: '07', aug: '08', sep: '09', oct: '10', nov: '11', dec: '12'
      };
      const month = monthMap[monthText.toLowerCase().slice(0, 3)];
      if (month) {
        return `${y}-${month}-${d.padStart(2, '0')}`;
      }
    }

    return undefined;
  };

  const detectCurrency = (text: string): string | undefined => {
    const normalized = text.toUpperCase();

    if (normalized.match(/\bINR\b|₹/)) return 'INR';
    if (normalized.match(/\bUSD\b|US\$|\$/)) return 'USD';
    if (normalized.match(/\bEUR\b|€/)) return 'EUR';
    if (normalized.match(/\bGBP\b|£/)) return 'GBP';
    if (normalized.match(/\bJPY\b|¥/)) return 'JPY';
    if (normalized.match(/\bCAD\b|C\$/)) return 'CAD';
    if (normalized.match(/\bAUD\b|A\$/)) return 'AUD';

    return undefined;
  };

  const parseOCRText = (text: string): OCRResult => {
    const result: OCRResult = { rawText: text };

    // Extract amount using multiple patterns
    const amountPatterns = [
      /(?:total|amount|grand total|subtotal)[:\s]*[$₹€£]?\s*([\d,]+\.?\d{0,2})/i,
      /[$₹€£]\s*([\d,]+\.?\d{0,2})/i,
      /(\d+(?:,\d{3})*(?:\.\d{2})?)/
    ];

    for (const pattern of amountPatterns) {
      const match = text.match(pattern);
      if (match && match[1]) {
        result.amount = match[1];
        break;
      }
    }

    // Extract date using multiple patterns
    const datePatterns = [
      /(\d{1,2}[.\/\-]\d{1,2}[.\/\-]\d{2,4})/,
      /(\d{1,2}\s+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+\d{4})/i,
      /((?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+\d{1,2},?\s+\d{4})/i,
      /(\d{4}[.\/\-]\d{1,2}[.\/\-]\d{1,2})/
    ];

    for (const pattern of datePatterns) {
      const match = text.match(pattern);
      if (match && match[1]) {
        result.date = normalizeDate(match[1]) || match[1];
        break;
      }
    }

    // Detect currency from symbols or ISO codes
    result.currency = detectCurrency(text);

    // Extract vendor (usually first non-empty line)
    const lines = text.split('\n').filter(line => line.trim().length > 0);
    if (lines.length > 0) {
      // Try to find a line that looks like a business name
      for (const line of lines.slice(0, 3)) {
        if (line.length > 3 && !line.match(/^\d+$/) && !line.toLowerCase().includes('receipt')) {
          result.vendor = line.trim();
          break;
        }
      }
    }

    return result;
  };

  const handleFileUpload = async (file: File) => {
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      setError('Please upload an image file (JPG, PNG, etc.)');
      setState('error');
      return;
    }

    // Validate file size (max 10MB)
    if (file.size > 10 * 1024 * 1024) {
      setError('File size must be less than 10MB');
      setState('error');
      return;
    }

    setState('processing');
    setError('');
    setProgress(0);

    try {
      // Create image URL
      const url = URL.createObjectURL(file);
      setImageUrl(url);

      // Run OCR
      const result = await Tesseract.recognize(
        url,
        'eng',
        {
          logger: (m) => {
            if (m.status === 'recognizing text') {
              setProgress(Math.round(m.progress * 100));
            }
          }
        }
      );

      // Parse OCR results
      const parsedResult = parseOCRText(result.data.text);
      setOcrResult(parsedResult);
      setState('complete');

      // Notify parent component
      onOCRComplete(parsedResult, url);

      toast.success('Receipt scanned successfully!');

    } catch (error) {
      console.error('OCR Error:', error);
      setError('Failed to process receipt. Please try again.');
      setState('error');
      toast.error('OCR processing failed');
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file) {
      handleFileUpload(file);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFileUpload(file);
    }
  };

  const resetScanner = () => {
    setState('idle');
    setProgress(0);
    setImageUrl('');
    setOcrResult({});
    setError('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const renderState = () => {
    switch (state) {
      case 'idle':
        return (
          <div className="text-center">
            <Upload className="w-16 h-16 text-slate-500 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-white mb-2">Scan Your Receipt</h3>
            <p className="text-slate-400 mb-6">
              Drag & drop or click to upload. JPG, PNG or PDF supported.
            </p>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileSelect}
              className="hidden"
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              className="px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
            >
              Upload Receipt
            </button>
          </div>
        );

      case 'processing':
        return (
          <div className="text-center">
            {imageUrl && (
              <img
                src={imageUrl}
                alt="Receipt preview"
                className="max-h-48 mx-auto mb-4 rounded-lg object-contain"
              />
            )}
            <div className="flex items-center justify-center mb-4">
              <Brain className="w-8 h-8 text-indigo-500 mr-3 animate-pulse" />
              <h3 className="text-lg font-semibold text-white">Reading receipt with OCR...</h3>
            </div>
            <div className="w-full bg-slate-700 rounded-full h-2 mb-2">
              <div
                className="bg-indigo-500 h-2 rounded-full transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
            <p className="text-slate-400 text-sm">This may take 10-20 seconds</p>
          </div>
        );

      case 'complete':
        return (
          <div className="text-center">
            {imageUrl && (
              <img
                src={imageUrl}
                alt="Receipt preview"
                className="max-h-32 mx-auto mb-4 rounded-lg object-contain"
              />
            )}
            <div className="mb-4 p-4 bg-green-500/10 border border-green-500/30 rounded-lg">
              <CheckCircle className="w-8 h-8 text-green-500 mx-auto mb-2" />
              <h3 className="text-lg font-semibold text-green-400 mb-2">OCR Complete</h3>
            </div>

            <div className="text-left space-y-2 mb-4">
              <div className="flex justify-between">
                <span className="text-slate-400">Amount detected:</span>
                <span className={ocrResult.amount ? 'text-green-400 font-medium' : 'text-yellow-400'}>
                  {ocrResult.amount ? `${ocrResult.amount}` : 'Not detected'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Date detected:</span>
                <span className={ocrResult.date ? 'text-green-400 font-medium' : 'text-yellow-400'}>
                  {ocrResult.date || 'Not detected'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Currency detected:</span>
                <span className={ocrResult.currency ? 'text-green-400 font-medium' : 'text-yellow-400'}>
                  {ocrResult.currency || 'Not detected'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Vendor:</span>
                <span className={ocrResult.vendor ? 'text-green-400 font-medium' : 'text-yellow-400'}>
                  {ocrResult.vendor || 'Not detected'}
                </span>
              </div>
            </div>

            <button
              onClick={resetScanner}
              className="px-4 py-2 bg-slate-700 text-white rounded-lg hover:bg-slate-600 transition-colors"
            >
              Scan Another
            </button>
          </div>
        );

      case 'error':
        return (
          <div className="text-center">
            <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-red-400 mb-2">OCR Failed</h3>
            <p className="text-slate-400 mb-6">{error}</p>
            <button
              onClick={resetScanner}
              className="px-6 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
            >
              Try Again
            </button>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="bg-slate-900 border-2 border-dashed border-slate-700 rounded-xl p-6">
      <div
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        className="min-h-[400px] flex items-center justify-center"
      >
        {renderState()}
      </div>
    </div>
  );
};