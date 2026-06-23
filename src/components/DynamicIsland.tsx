/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Camera, Video, Zap, FileCode, Check, AlertCircle } from 'lucide-react';
import { ActiveMode } from '../types';

interface DynamicIslandProps {
  activeMode: ActiveMode;
  isRecording: boolean;
  recordingSeconds: number;
  toastMessage: { text: string; type: 'success' | 'info' | 'error' } | null;
  flashMode: string;
}

export default function DynamicIsland({
  activeMode,
  isRecording,
  recordingSeconds,
  toastMessage,
  flashMode
}: DynamicIslandProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  // Auto expand island briefly when toast message triggers
  useEffect(() => {
    if (toastMessage) {
      setIsExpanded(true);
      const timer = setTimeout(() => {
        setIsExpanded(false);
      }, 3500);
      return () => clearTimeout(timer);
    }
  }, [toastMessage]);

  const formatTimer = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const remaining = secs % 60;
    return `${mins.toString().padStart(2, '0')}:${remaining.toString().padStart(2, '0')}`;
  };

  return (
    <div className="absolute top-4 left-0 right-0 z-50 flex justify-center pointer-events-none">
      <motion.div
        id="dynamic-island"
        layout
        transition={{ type: 'spring', stiffness: 350, damping: 25 }}
        className="bg-black text-white rounded-full flex items-center justify-between px-4 py-2 cursor-pointer pointer-events-auto h-10 shadow-2xl border border-neutral-800/50 filter backdrop-blur-xl"
        style={{
          width: isExpanded || isRecording || toastMessage ? '280px' : '120px',
          borderRadius: isExpanded || toastMessage ? '24px' : '9999px',
          height: isExpanded && toastMessage ? 'auto' : '40px',
          paddingTop: isExpanded && toastMessage ? '12px' : '8px',
          paddingBottom: isExpanded && toastMessage ? '12px' : '8px'
        }}
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <AnimatePresence mode="popLayout">
          {/* Active Recording State */}
          {isRecording ? (
            <motion.div
              key="recording"
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              className="flex items-center justify-between w-full font-sans text-xs tracking-tight"
            >
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse" />
                <span className="font-semibold text-red-500">REC</span>
              </div>
              <span className="font-mono bg-neutral-900/80 px-2.5 py-0.5 rounded-full text-[11px] border border-neutral-800">
                {formatTimer(recordingSeconds)}
              </span>
              <div className="flex items-center gap-1.5 opacity-80">
                <Video className="w-3.5 h-3.5 text-red-400" />
              </div>
            </motion.div>
          ) : toastMessage ? (
            /* Toast / Action State */
            <motion.div
              key="toast"
              initial={{ opacity: 0, y: -5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 5 }}
              className="flex items-center gap-2.5 w-full text-xs font-sans text-left"
            >
              {toastMessage.type === 'success' && (
                <div className="bg-emerald-500/20 p-1 rounded-full">
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                </div>
              )}
              {toastMessage.type === 'error' && (
                <div className="bg-rose-500/20 p-1 rounded-full">
                  <AlertCircle className="w-3.5 h-3.5 text-rose-400" />
                </div>
              )}
              {toastMessage.type === 'info' && (
                <div className="bg-sky-500/20 p-1 rounded-full">
                  <FileCode className="w-3.5 h-3.5 text-sky-400" />
                </div>
              )}
              <span className="font-medium tracking-tight text-[11px] truncate flex-1 leading-tight text-neutral-200">
                {toastMessage.text}
              </span>
            </motion.div>
          ) : (
            /* Idle Pill State */
            <motion.div
              key="idle"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex items-center justify-center gap-2 w-full text-[11px] font-medium font-sans text-neutral-400"
            >
              {activeMode === 'VIDEO' || activeMode === 'CINEMATIC' ? (
                <>
                  <Video className="w-3 h-3 text-red-500" />
                  <span>{activeMode}</span>
                </>
              ) : (
                <>
                  <Camera className="w-3 h-3 text-neutral-300" />
                  <span>{activeMode}</span>
                </>
              )}
              {flashMode !== 'OFF' && (
                <div className="flex items-center border-l border-neutral-800 pl-1.5 ml-0.5">
                  <Zap className="w-2.5 h-2.5 text-amber-400 fill-amber-400 mr-0.5" />
                  <span className="text-[9px] text-amber-500 font-bold">{flashMode}</span>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
