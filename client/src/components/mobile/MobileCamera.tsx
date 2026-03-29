import React, { useState, useRef, useCallback, useEffect } from 'react';
import { Camera, X, RotateCw, Upload, Image as ImageIcon } from 'lucide-react';

interface MobileCameraProps {
  onCapture: (imageData: string, file: File) => void;
  onClose: () => void;
  isOpen: boolean;
}

export const MobileCamera: React.FC<MobileCameraProps> = ({ 
  onCapture, 
  onClose, 
  isOpen 
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('environment');
  const [isCapturing, setIsCapturing] = useState(false);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [hasCamera, setHasCamera] = useState(true);
  const [torchSupported, setTorchSupported] = useState(false);
  const [torchOn, setTorchOn] = useState(false);

  // Start camera
  const startCamera = useCallback(async () => {
    try {
      setError(null);
      
      const constraints = {
        video: {
          facingMode: facingMode,
          width: { ideal: 1920 },
          height: { ideal: 1080 }
        }
      };

      const mediaStream = await navigator.mediaDevices.getUserMedia(constraints);
      
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
        videoRef.current.play();
      }

      setStream(mediaStream);
      setHasCamera(true);

      // Check if torch is supported
      const track = mediaStream.getVideoTracks()[0];
      const capabilities = track.getCapabilities();
      if (capabilities && 'torch' in capabilities) {
        setTorchSupported(true);
      }

    } catch (err) {
      console.error('Error accessing camera:', err);
      setError('Unable to access camera. Please check permissions.');
      setHasCamera(false);
    }
  }, [facingMode]);

  // Stop camera
  const stopCamera = useCallback(() => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
  }, [stream]);

  // Switch camera
  const switchCamera = useCallback(() => {
    stopCamera();
    setFacingMode(prev => prev === 'user' ? 'environment' : 'user');
  }, [stopCamera]);

  // Toggle torch
  const toggleTorch = useCallback(async () => {
    if (!stream || !torchSupported) return;

    const track = stream.getVideoTracks()[0];
    try {
      await (track as any).applyConstraints({
        advanced: [{ torch: !torchOn }]
      });
      setTorchOn(!torchOn);
    } catch (err) {
      console.error('Error toggling torch:', err);
    }
  }, [stream, torchSupported, torchOn]);

  // Capture photo
  const capturePhoto = useCallback(() => {
    if (!videoRef.current || !canvasRef.current) return;

    setIsCapturing(true);
    
    const video = videoRef.current;
    const canvas = canvasRef.current;
    const context = canvas.getContext('2d');

    if (context) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      context.drawImage(video, 0, 0, canvas.width, canvas.height);

      // Add capture animation effect
      canvas.style.opacity = '0';
      setTimeout(() => {
        if (canvas) {
          canvas.style.opacity = '1';
        }
      }, 100);

      const imageData = canvas.toDataURL('image/jpeg', 0.9);
      setCapturedImage(imageData);

      // Convert to File object
      canvas.toBlob((blob) => {
        if (blob) {
          const file = new File([blob], 'receipt.jpg', { type: 'image/jpeg' });
          onCapture(imageData, file);
        }
      }, 'image/jpeg', 0.9);

      setTimeout(() => {
        setIsCapturing(false);
      }, 500);
    }
  }, [onCapture]);

  // Handle file upload
  const handleFileUpload = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file && file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const imageData = e.target?.result as string;
        onCapture(imageData, file);
      };
      reader.readAsDataURL(file);
    }
  }, [onCapture]);

  // Retake photo
  const retakePhoto = useCallback(() => {
    setCapturedImage(null);
    setIsCapturing(false);
  }, []);

  // Initialize camera on mount
  useEffect(() => {
    if (isOpen) {
      startCamera();
    }

    return () => {
      stopCamera();
    };
  }, [isOpen, startCamera, stopCamera]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-95 z-50 flex items-center justify-center p-4">
      <div className="bg-slate-900 rounded-xl w-full max-w-md mx-auto overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-slate-700">
          <h3 className="text-white font-semibold">Scan Receipt</h3>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Camera View or Captured Image */}
        <div className="relative bg-black">
          {capturedImage ? (
            <div className="relative">
              <img 
                src={capturedImage} 
                alt="Captured receipt" 
                className="w-full h-64 object-contain"
              />
              <div className="absolute top-4 right-4 flex space-x-2">
                <button
                  onClick={retakePhoto}
                  className="p-2 bg-slate-800 bg-opacity-80 rounded-full text-white hover:bg-opacity-100 transition-all"
                >
                  <RotateCw className="w-5 h-5" />
                </button>
                <button
                  onClick={() => {
                    onCapture(capturedImage, new File([], 'receipt.jpg', { type: 'image/jpeg' }));
                    onClose();
                  }}
                  className="p-2 bg-green-600 rounded-full text-white hover:bg-green-700 transition-colors"
                >
                  <Upload className="w-5 h-5" />
                </button>
              </div>
            </div>
          ) : (
            <div className="relative">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="w-full h-64 object-cover"
              />
              <canvas
                ref={canvasRef}
                className="hidden"
              />
              
              {/* Camera Controls */}
              <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between">
                <div className="flex space-x-2">
                  {hasCamera && (
                    <button
                      onClick={switchCamera}
                      className="p-3 bg-slate-800 bg-opacity-80 rounded-full text-white hover:bg-opacity-100 transition-all"
                    >
                      <RotateCw className="w-5 h-5" />
                    </button>
                  )}
                  
                  {torchSupported && (
                    <button
                      onClick={toggleTorch}
                      className={`p-3 rounded-full transition-all ${
                        torchOn 
                          ? 'bg-yellow-500 text-white' 
                          : 'bg-slate-800 bg-opacity-80 text-white hover:bg-opacity-100'
                      }`}
                    >
                      💡
                    </button>
                  )}
                </div>

                <div className="flex space-x-2">
                  <label className="p-3 bg-slate-800 bg-opacity-80 rounded-full text-white hover:bg-opacity-100 transition-all cursor-pointer">
                    <Upload className="w-5 h-5" />
                    <input
                      type="file"
                      accept="image/*"
                      capture="environment"
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                  </label>
                  
                  <button
                    onClick={capturePhoto}
                    disabled={isCapturing}
                    className={`p-3 rounded-full transition-all ${
                      isCapturing 
                        ? 'bg-red-500 text-white animate-pulse' 
                        : 'bg-indigo-600 text-white hover:bg-indigo-700'
                    }`}
                  >
                    <Camera className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Capture Flash Effect */}
              {isCapturing && (
                <div className="absolute inset-0 bg-white animate-pulse pointer-events-none" />
              )}
            </div>
          )}

          {/* Error Message */}
          {error && (
            <div className="absolute inset-0 bg-slate-900 bg-opacity-95 flex items-center justify-center p-4">
              <div className="text-center">
                <X className="w-12 h-12 text-red-500 mx-auto mb-4" />
                <p className="text-white text-lg mb-2">Camera Error</p>
                <p className="text-slate-400 text-sm">{error}</p>
                <button
                  onClick={startCamera}
                  className="mt-4 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
                >
                  Retry
                </button>
              </div>
            </div>
          )}

          {/* No Camera Message */}
          {!hasCamera && !error && (
            <div className="absolute inset-0 bg-slate-900 bg-opacity-95 flex items-center justify-center p-4">
              <div className="text-center">
                <ImageIcon className="w-12 h-12 text-slate-500 mx-auto mb-4" />
                <p className="text-white text-lg mb-2">No Camera Available</p>
                <p className="text-slate-400 text-sm mb-4">Please upload a receipt image instead</p>
                <label className="inline-block px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors cursor-pointer">
                  <Upload className="w-5 h-5 inline mr-2" />
                  Choose File
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </label>
              </div>
            </div>
          )}
        </div>

        {/* Instructions */}
        {!capturedImage && !error && (
          <div className="p-4 bg-slate-800">
            <div className="flex items-center space-x-3">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
              <p className="text-slate-300 text-sm">
                Review the captured receipt and confirm if it's clear
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};