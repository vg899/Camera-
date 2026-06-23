/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Camera, RefreshCw, Zap, Grid, Eye, EyeOff, ShieldAlert, Sliders, Play, Square, Circle } from 'lucide-react';
import { ActiveMode, FlashMode, FilterParameters, CameraSettings } from '../types';
import { getCssFilterString } from '../lib/xmlParser';

interface CameraViewProps {
  activeMode: ActiveMode;
  parameters: FilterParameters;
  settings: CameraSettings;
  activeFilterName: string;
  isRecording: boolean;
  onStartRecording: () => void;
  onStopRecording: () => void;
  onCapturePhoto: (canvas: HTMLCanvasElement) => void;
  onCaptureVideo: (blobUrl: string, duration: number) => void;
}

export default function CameraView({
  activeMode,
  parameters,
  settings,
  activeFilterName,
  isRecording,
  onStartRecording,
  onStopRecording,
  onCapturePhoto,
  onCaptureVideo
}: CameraViewProps) {
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('environment');
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  
  // Custom Zoom values: 0.5x, 1x, 2x, 5x
  const [zoomRatio, setZoomRatio] = useState<number>(1.0);
  
  // Custom Exposure Value state mapped next to focus point
  const [exposureBias, setExposureBias] = useState<number>(0.0);
  
  // Grid Overlay
  const [showGrid, setShowGrid] = useState(settings.enableGrid);

  // Focus Ring
  const [focusPoint, setFocusPoint] = useState<{ x: number; y: number } | null>(null);
  const [isExposureDragging, setIsExposureDragging] = useState(false);
  const touchStartY = useRef<number>(0);

  // Split-screen comparison slider position
  const [isCompareActive, setIsCompareActive] = useState(false);
  const [compareSplitX, setCompareSplitX] = useState<number>(50); // percentage

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Recording Ref
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const recordingStartTimeRef = useRef<number>(0);

  // Initialize camera
  useEffect(() => {
    startCamera();
    return () => {
      stopCamera();
    };
  }, [facingMode]);

  // Sync state settings grid
  useEffect(() => {
    setShowGrid(settings.enableGrid);
  }, [settings.enableGrid]);

  const startCamera = async () => {
    try {
      setCameraError(null);
      stopCamera();

      // Constrain options
      const constraints: MediaStreamConstraints = {
        video: {
          facingMode: facingMode,
          width: settings.resolution === '4k' ? { ideal: 3840 } : settings.resolution === '1080p' ? { ideal: 1920 } : { ideal: 1280 },
          height: settings.resolution === '4k' ? { ideal: 2160 } : settings.resolution === '1080p' ? { ideal: 1080 } : { ideal: 720 },
        },
        audio: activeMode === 'VIDEO' || activeMode === 'CINEMATIC'
      };

      if (!navigator || !navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function') {
        throw new Error('WebRTC mediaDevices or getUserMedia is not supported, enabled, or accessible in this iframe environment.');
      }

      const mediaStream = await navigator.mediaDevices.getUserMedia(constraints);
      setStream(mediaStream);
      setIsCameraActive(true);

      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
    } catch (err) {
      console.warn('Camera capture failed, starting premium studio simulation mode:', err);
      setIsCameraActive(false);
      setCameraError('Please connect a client camera or permit site permissions for live video. Utilizing Studio Simulator scene.');
    }
  };

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
      setStream(null);
    }
    setIsCameraActive(false);
  };

  const switchCamera = () => {
    setFacingMode((prev) => (prev === 'user' ? 'environment' : 'user'));
  };

  // Video recording actions
  useEffect(() => {
    if (isRecording) {
      startMediaRecording();
    } else {
      stopMediaRecording();
    }
  }, [isRecording]);

  const startMediaRecording = () => {
    if (!stream) return;
    recordedChunksRef.current = [];
    recordingStartTimeRef.current = Date.now();

    try {
      if (typeof MediaRecorder === 'undefined') {
        throw new Error('MediaRecorder API is not available or supported in this browser or iframe sandbox.');
      }
      const options = { mimeType: 'video/webm;codecs=vp9,opus' };
      const recorder = new MediaRecorder(stream, MediaRecorder.isTypeSupported(options.mimeType) ? options : undefined);

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          recordedChunksRef.current.push(e.data);
        }
      };

      recorder.onstop = () => {
        const blob = new Blob(recordedChunksRef.current, { type: 'video/webm' });
        const blobUrl = URL.createObjectURL(blob);
        const duration = Math.round((Date.now() - recordingStartTimeRef.current) / 1000);
        onCaptureVideo(blobUrl, duration);
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
    } catch (e) {
      console.error('Failed to initialize media recorder', e);
    }
  };

  const stopMediaRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
  };

  // Capture Photo action
  const handlePhotoCapture = () => {
    const canvas = canvasRef.current;
    const video = videoRef.current;

    if (canvas) {
      const ctx = canvas.getContext('2d');
      if (ctx) {
        if (isCameraActive && video) {
          // Live camera frame capture code
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
          
          // Apply filter on canvas to save high-res render fully baked
          ctx.filter = getCssFilterString({
            ...parameters,
            exposure: parameters.exposure + exposureBias
          });

          // Draw frame with mirroring if using front facing camera
          if (facingMode === 'user') {
            ctx.translate(canvas.width, 0);
            ctx.scale(-1, 1);
          }
          
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          
          // Revert matrix changes
          if (facingMode === 'user') {
            ctx.setTransform(1, 0, 0, 1, 0, 0);
          }
          
          onCapturePhoto(canvas);
        } else {
          // Capture simulated canvas layout with filter baked
          canvas.width = 1920;
          canvas.height = 1080;
          
          ctx.filter = getCssFilterString({
            ...parameters,
            exposure: parameters.exposure + exposureBias
          });

          // Draw stylized simulation landscape representation
          ctx.fillStyle = '#111827'; // Dark Studio
          ctx.fillRect(0, 0, canvas.width, canvas.height);

          // Beautiful sun gradient
          const grad = ctx.createRadialGradient(960, 540, 50, 960, 540, 600);
          grad.addColorStop(0, '#f59e0b');
          grad.addColorStop(0.4, '#dc2626');
          grad.addColorStop(1, '#111827');
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, canvas.width, canvas.height);

          // Add metadata overlay
          ctx.filter = 'none';
          ctx.fillStyle = 'white';
          ctx.font = 'bold 36px sans-serif';
          ctx.fillText(`iPhone Filter Studio: ${activeFilterName}`, 100, 950);
          ctx.fillStyle = '#9ca3af';
          ctx.font = '24px monospace';
          ctx.fillText(`MODE: ${activeMode} | RES: ${canvas.width}x${canvas.height} | TIME: ${new Date().toLocaleTimeString()}`, 100, 1000);

          onCapturePhoto(canvas);
        }
      }
    }
  };

  // Screen Tapping for Focus point
  const handleScreenClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!containerRef.current) return;
    
    // Ignore trigger clicks on control buttons classes
    if ((e.target as HTMLElement).closest('.ignore-camera-focus')) {
      return;
    }

    const rect = containerRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    setFocusPoint({ x, y });
    touchStartY.current = e.clientY;

    // Reset focus indicator after 3 seconds
    const timer = setTimeout(() => {
      setFocusPoint(null);
    }, 3000);

    return () => clearTimeout(timer);
  };

  const handleExposureMouseDown = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsExposureDragging(true);
    touchStartY.current = e.clientY;
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isExposureDragging) return;
    const deltaY = touchStartY.current - e.clientY;
    // Map vertical dragging 200px to -2.0 to 2.0 EV stops
    const change = deltaY / 100;
    setExposureBias((prev) => Math.max(-2.5, Math.min(2.5, prev + change)));
    touchStartY.current = e.clientY;
  };

  const handleMouseUp = () => {
    setIsExposureDragging(false);
  };

  useEffect(() => {
    if (isExposureDragging) {
      window.addEventListener('mouseup', handleMouseUp);
      return () => window.removeEventListener('mouseup', handleMouseUp);
    }
  }, [isExposureDragging]);

  // Compute final combined styles
  const activeFiltersCombined = getCssFilterString({
    ...parameters,
    exposure: parameters.exposure + exposureBias
  });

  return (
    <div
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onClick={handleScreenClick}
      className="relative w-full h-full bg-neutral-950 overflow-hidden rounded-3xl border border-neutral-900 shadow-inner flex items-center justify-center cursor-crosshair select-none"
    >
      {/* Hidden high-res snapshot canvas */}
      <canvas ref={canvasRef} className="hidden" />

      {/* Screen Frame Media elements */}
      {isCameraActive ? (
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className="absolute inset-0 w-full h-full object-cover"
          style={{
            transform: `scale(${zoomRatio}) ${facingMode === 'user' ? 'scaleX(-1)' : 'scaleX(1)'}`,
            filter: isCompareActive ? 'none' : activeFiltersCombined,
            transition: 'transform 0.4s cubic-bezier(0.16, 1, 0.3, 1)'
          }}
        />
      ) : (
        /* UI Studio Computational Simulator Scene - triggers when device camera is absent */
        <div 
          className="absolute inset-0 w-full h-full transition-transform duration-500 overflow-hidden flex items-center justify-center bg-cover bg-center"
          style={{
            backgroundImage: `url('https://images.unsplash.com/photo-1506744038136-46273834b3fb?q=80&w=640&auto=format&fit=crop')`,
            transform: `scale(${zoomRatio})`,
            filter: isCompareActive ? 'none' : activeFiltersCombined,
            transition: 'transform 0.4s cubic-bezier(0.16, 1, 0.3, 1)'
          }}
        >
          {/* Ambient lighting animation overlay */}
          <div className="absolute inset-0 bg-gradient-to-tr from-rose-500/10 via-transparent to-teal-500/10 mix-blend-color-burn animate-pulse pointer-events-none" />
        </div>
      )}

      {/* BEFORE / AFTER Slider Compare split layer */}
      {isCompareActive && (
        <div 
          className="absolute inset-0 w-full h-full pointer-events-none"
          style={{ mixBlendMode: 'normal' }}
        >
          {/* Overlay representing Filtered side using clip-path */}
          <div 
            className="absolute inset-0 w-full h-full bg-cover bg-center"
            style={{
              clipPath: `polygon(${compareSplitX}% 0, 100% 0, 100% 100%, ${compareSplitX}% 100%)`,
              transition: 'none'
            }}
          >
            {isCameraActive ? (
              <video
                autoPlay
                playsInline
                muted
                className="absolute inset-0 w-full h-full object-cover pointer-events-none"
                style={{
                  transform: `scale(${zoomRatio}) ${facingMode === 'user' ? 'scaleX(-1)' : 'scaleX(1)'}`,
                  filter: activeFiltersCombined,
                }}
              />
            ) : (
              <div 
                className="absolute inset-0 w-full h-full bg-cover bg-center pointer-events-none"
                style={{
                  backgroundImage: `url('https://images.unsplash.com/photo-1506744038136-46273834b3fb?q=80&w=640&auto=format&fit=crop')`,
                  transform: `scale(${zoomRatio})`,
                  filter: activeFiltersCombined,
                }}
              />
            )}
          </div>

          {/* Interactive Split slider wire */}
          <div 
            className="absolute top-0 bottom-0 w-1 bg-white cursor-ew-resize flex items-center justify-center pointer-events-auto shadow-xl"
            style={{ left: `${compareSplitX}%` }}
            onTouchMove={(e) => {
              const rect = containerRef.current?.getBoundingClientRect();
              if (rect) {
                const clientX = e.touches[0].clientX;
                const percent = Math.max(0, Math.min(100, ((clientX - rect.left) / rect.width) * 100));
                setCompareSplitX(percent);
              }
            }}
            /* Mappings for quick adjustments */
          >
            <div className="bg-white text-black p-1.5 rounded-full select-none text-[8px] font-extrabold uppercase shadow-xl tracking-tight leading-none">
              SPLIT
            </div>
          </div>
        </div>
      )}

      {/* 3x3 Composition Rule lines */}
      {showGrid && (
        <div id="camera-grid" className="absolute inset-0 grid grid-cols-3 grid-rows-3 pointer-events-none">
          <div className="border-b border-r border-white/25" />
          <div className="border-b border-r border-white/25" />
          <div className="border-b border-white/25" />
          <div className="border-b border-r border-white/25" />
          <div className="border-b border-r border-white/25" />
          <div className="border-b border-white/25" />
          <div className="border-r border-white/25" />
          <div className="border-r border-white/25" />
          <div className="" />
        </div>
      )}

      {/* Simulated Flash screen trigger */}
      <AnimatePresence>
        {isExposureDragging && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.15 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-white pointer-events-none mix-blend-overlay z-10"
          />
        )}
      </AnimatePresence>

      {/* Focus Indicator / Exposure Ring */}
      {focusPoint && (
        <motion.div
          initial={{ scale: 2, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 1.5, opacity: 0 }}
          style={{
            position: 'absolute',
            left: focusPoint.x - 30,
            top: focusPoint.y - 30,
            width: 60,
            height: 60,
          }}
          className="pointer-events-none z-30"
        >
          {/* Gold Focus Ring */}
          <div className="absolute inset-0 border border-yellow-400 rounded-lg animate-pulse" />
          
          {/* Vertical Exposure Bias drag handles */}
          <div 
            onMouseDown={handleExposureMouseDown}
            onTouchStart={(e) => {
              e.stopPropagation();
              setIsExposureDragging(true);
              touchStartY.current = e.touches[0].clientY;
            }}
            onTouchMove={(e) => {
              if (!isExposureDragging) return;
              const deltaY = touchStartY.current - e.touches[0].clientY;
              const change = deltaY / 120;
              setExposureBias((prev) => Math.max(-2.5, Math.min(2.5, prev + change)));
              touchStartY.current = e.touches[0].clientY;
            }}
            onTouchEnd={() => setIsExposureDragging(false)}
            className="absolute right-[-24px] top-1/2 transform -translate-y-1/2 p-2 pointer-events-auto cursor-ns-resize rounded-full bg-black/40 filter backdrop-blur-sm border border-yellow-400/20 active:scale-110 transition-all ignore-camera-focus flex flex-col gap-0.5 items-center justify-center text-yellow-400"
          >
            <Zap className={`w-3.5 h-3.5 transition-all ${isExposureDragging ? 'text-yellow-300 animate-spin' : 'text-yellow-400'}`} />
            <span className="font-mono text-[8px] font-bold mt-0.5 leading-none">
              {exposureBias > 0 ? `+${exposureBias.toFixed(1)}` : exposureBias.toFixed(1)}
            </span>
          </div>
        </motion.div>
      )}

      {/* TOP FLOATING OVERLAYS (Grid, Switch camera, Flash mode toggles) */}
      <div className="absolute top-4 left-4 right-4 flex items-center justify-between z-40">
        <button
          onClick={() => setShowGrid(!showGrid)}
          className="ignore-camera-focus p-2 rounded-full bg-black/60 filter backdrop-blur-md text-white border border-neutral-800/80 active:scale-95 transition-all hover:bg-neutral-900/80 cursor-pointer"
        >
          <Grid className={`w-4 h-4 ${showGrid ? 'text-yellow-400' : 'text-neutral-300'}`} />
        </button>

        {/* Live Filter Indicator badge */}
        <div className="py-1 px-3 bg-black/70 filter backdrop-blur-md rounded-full text-[10px] font-semibold text-neutral-300 border border-neutral-800 tracking-wider uppercase pointer-events-none select-none">
          {activeFilterName}
        </div>

        {/* Switch camera / lens trigger */}
        <button
          onClick={switchCamera}
          className="ignore-camera-focus p-2 rounded-full bg-black/60 filter backdrop-blur-md text-white border border-neutral-800/80 active:scale-95 transition-all hover:bg-neutral-900/80 cursor-pointer"
        >
          <RefreshCw className="w-4 h-4 text-neutral-300" />
        </button>
      </div>

      {/* LENS RATIO SLIDER (Focal Zoom trigger zoom values) */}
      <div className="absolute bottom-16 left-0 right-0 flex justify-center gap-2.5 z-40 ignore-camera-focus">
        {[0.5, 1.0, 2.0, 5.0].map((val) => {
          const isActive = zoomRatio === val;
          return (
            <button
              key={val}
              onClick={() => {
                setZoomRatio(val);
                // Trigger quick virtual device vibe feedback simulation
                if (navigator.vibrate) {
                  navigator.vibrate(12);
                }
              }}
              className={`w-9 h-9 rounded-full flex items-center justify-center text-[10px] font-bold border filter backdrop-blur-md transition-all cursor-pointer ${
                isActive
                  ? 'bg-white text-black border-white scale-110 shadow-lg'
                  : 'bg-black/60 text-neutral-300 border-neutral-800/60 hover:text-white hover:border-neutral-700'
              }`}
            >
              {val === 0.5 ? '0.5' : val === 1.0 ? '1x' : val === 2.0 ? '2x' : '5x'}
            </button>
          );
        })}
      </div>

      {/* LOWER CAMERA OVERLAY CORNERS (Compare Slider toggle, Simulated indicator error) */}
      <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between z-40 ignore-camera-focus">
        {/* Toggle Slide compare overlay Split */}
        <button
          onClick={() => {
            setIsCompareActive(!isCompareActive);
            // Toggle reset split position
            setCompareSplitX(50);
          }}
          className={`p-2 rounded-full filter backdrop-blur-md border text-white transition-all cursor-pointer active:scale-95 ${
            isCompareActive
              ? 'bg-yellow-500/80 border-yellow-500 shadow-md ring-1 ring-yellow-400 text-black'
              : 'bg-black/60 border-neutral-800/80 leading-none text-neutral-300 hover:text-white'
          }`}
          title="Compare live split slider"
        >
          <Sliders className="w-4 h-4" />
        </button>

        {/* Error/Warning Simulator indicator */}
        {cameraError && (
          <div className="flex items-center gap-1.5 py-1 px-2.5 bg-black/60 filter backdrop-blur-sm rounded-lg border border-amber-500/20 text-[9px] text-amber-500 leading-tight block truncate pointer-events-none max-w-[190px]">
            <ShieldAlert className="w-3 h-3 shrink-0" />
            <span className="truncate">Simulating lens output</span>
          </div>
        )}

        {/* Hold to Compare quick hold button */}
        <button
          onMouseDown={() => setIsCompareActive(true)}
          onMouseUp={() => setIsCompareActive(false)}
          onTouchStart={() => setIsCompareActive(true)}
          onTouchEnd={() => setIsCompareActive(false)}
          className="px-3 py-1.5 rounded-full bg-black/60 filter backdrop-blur-md border border-neutral-800/80 text-[10px] font-bold tracking-wider text-neutral-300 transition-all select-none cursor-pointer active:bg-neutral-800/80 hover:text-white"
        >
          HOLD COMPARE
        </button>
      </div>

      {/* CAPTURE BUTTON TRIGGER FLOATER (Triggers in parent App.tsx control bar for better spacing, listed here as standard action fallback helper) */}
      <button 
        id="hidden-trigger-capture-btn"
        className="hidden" 
        onClick={handlePhotoCapture} 
      />
    </div>
  );
}
