/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Image, Video, Share2, Download, Trash2, X, Film, Info, Calendar, MonitorPlay } from 'lucide-react';
import { GalleryItem } from '../types';

interface GalleryViewProps {
  items: GalleryItem[];
  onDeleteItem: (id: string) => void;
  onDownloadItem: (item: GalleryItem) => void;
  onShareItem: (item: GalleryItem) => void;
}

export default function GalleryView({
  items,
  onDeleteItem,
  onDownloadItem,
  onShareItem
}: GalleryViewProps) {
  const [activeTab, setActiveTab] = useState<'all' | 'photo' | 'video'>('all');
  const [selectedItem, setSelectedItem] = useState<GalleryItem | null>(null);
  const [showMetadataInfo, setShowMetadataInfo] = useState(false);

  // Filter gallery items by active tab
  const filteredItems = items.filter((item) => {
    if (activeTab === 'photo') return item.type === 'photo';
    if (activeTab === 'video') return item.type === 'video';
    return true; // 'all'
  });

  const formatDuration = (secs?: number) => {
    if (!secs) return '0:00';
    const m = Math.floor(secs / 60);
    const s = Math.round(secs % 60);
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return `${d.toLocaleDateString()} at ${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
  };

  return (
    <div className="flex flex-col gap-4 text-white h-full max-h-[480px] overflow-hidden select-none">
      {/* Tab select bar */}
      <div className="flex items-center justify-between pb-2 border-b border-neutral-800/80">
        <div className="flex bg-neutral-900/60 p-1 rounded-full border border-neutral-800/60 font-sans">
          {(['all', 'photo', 'video'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-3 py-1 text-[10px] font-semibold tracking-wide uppercase rounded-full transition-all cursor-pointer whitespace-nowrap active:scale-95 ${
                activeTab === tab
                  ? 'bg-white text-black shadow'
                  : 'text-neutral-400 hover:text-white'
              }`}
            >
              {tab === 'all' ? 'All Assets' : tab === 'photo' ? 'Photos' : 'Videos'}
            </button>
          ))}
        </div>
        <span className="text-[10px] bg-neutral-900 border border-neutral-800 text-neutral-400 font-bold px-2.5 py-1 rounded-full">
          {items.length} Assets Stored
        </span>
      </div>

      {/* Grid container */}
      <div className="flex-1 overflow-y-auto max-h-[350px] pr-1 custom-scrollbar">
        {filteredItems.length === 0 ? (
          <div className="w-full h-40 flex flex-col items-center justify-center border border-dashed border-neutral-800 rounded-2xl p-6 text-center text-neutral-500">
            {activeTab === 'video' ? (
              <Film className="w-8 h-8 text-neutral-700 mb-2 animate-pulse" />
            ) : (
              <Image className="w-8 h-8 text-neutral-700 mb-2 animate-pulse" />
            )}
            <span className="text-xs font-semibold uppercase tracking-wider text-neutral-400">Library Empty</span>
            <span className="text-[10px] mt-1 text-neutral-500">Captures will save instantly to IndexedDB in real-time</span>
          </div>
        ) : (
          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2 select-none">
            {filteredItems.map((item) => (
              <motion.div
                key={item.id}
                layoutId={`gallery-item-${item.id}`}
                onClick={() => setSelectedItem(item)}
                className="relative aspect-square rounded-xl overflow-hidden cursor-pointer border border-neutral-900 group shadow-md"
              >
                {item.type === 'photo' ? (
                  <img
                    src={item.url}
                    alt="Captured assets"
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                ) : (
                  <div className="relative w-full h-full">
                    {/* For videos, show simulated videoplay or thumbnail if there is one */}
                    <div className="absolute inset-0 bg-neutral-900/40" />
                    <img
                      src={item.thumbnailUrl || 'https://images.unsplash.com/photo-1536440136628-849c177e76a1?q=80&w=120&auto=format&fit=crop'}
                      alt="Captured video placeholder"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 flex items-center justify-center bg-black/30 group-hover:bg-black/10 transition-colors">
                      <MonitorPlay className="w-6 h-6 text-white text-shadow" />
                    </div>
                    {/* Video Duration */}
                    <div className="absolute bottom-1 right-1 px-1 bg-black/60 rounded text-[8px] font-bold text-white font-mono">
                      {formatDuration(item.duration)}
                    </div>
                  </div>
                )}

                {/* Filter tags applied badge */}
                {item.filterName && (
                  <div className="absolute bottom-1 left-1 px-1 bg-black/60 filter backdrop-blur-sm rounded text-[7px] font-bold text-sky-400 truncate max-w-[90%] scale-90 origin-left">
                    {item.filterName}
                  </div>
                )}
              </motion.div>
            ))}
          </div>
        )}
      </div>

      {/* FULL SCREEN MODAL OVERLAY VIEW */}
      <AnimatePresence>
        {selectedItem && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/98 z-50 flex flex-col select-none filter backdrop-blur-xl"
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between p-4 bg-neutral-950/80 border-b border-neutral-900/60">
              <div className="flex flex-col">
                <span className="text-xs font-extrabold uppercase tracking-widest text-sky-400">
                  {selectedItem.type === 'photo' ? 'Captured Photo' : 'Captured Video Preset'}
                </span>
                <span className="text-[10px] text-neutral-400 font-mono">
                  {selectedItem.id}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setShowMetadataInfo(!showMetadataInfo)}
                  className={`p-2 rounded-full border transition-all cursor-pointer ${
                    showMetadataInfo
                      ? 'bg-white text-black border-white'
                      : 'bg-neutral-900 text-neutral-300 border-neutral-800 hover:text-white'
                  }`}
                  title="Display metadata information"
                >
                  <Info className="w-4 h-4" />
                </button>
                <button
                  onClick={() => {
                    setSelectedItem(null);
                    setShowMetadataInfo(false);
                  }}
                  className="p-2 rounded-full bg-neutral-900 hover:bg-neutral-800 text-neutral-300 hover:text-white border border-neutral-800 transition-all cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Modal Main Stage media preview */}
            <div className="flex-1 flex items-center justify-center p-4 relative overflow-hidden bg-radial from-neutral-900 to-black">
              {selectedItem.type === 'photo' ? (
                <motion.img
                  layoutId={`gallery-item-${selectedItem.id}`}
                  src={selectedItem.url}
                  alt="Full-screen photo format"
                  className="max-w-full max-h-[60vh] rounded-2xl object-contain shadow-2xl border border-neutral-900-50"
                />
              ) : (
                <div className="relative max-w-full max-h-[60vh] rounded-2xl overflow-hidden shadow-2xl border border-neutral-900">
                  <video
                    src={selectedItem.url}
                    controls
                    autoPlay
                    playsInline
                    className="max-w-full max-h-[60vh]"
                  />
                </div>
              )}

              {/* Slide from metadata details */}
              <AnimatePresence>
                {showMetadataInfo && (
                  <motion.div
                    initial={{ y: 50, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={{ y: 50, opacity: 0 }}
                    className="absolute bottom-4 left-4 right-4 bg-black/90 p-4 border border-neutral-800 rounded-2xl shadow-xl backdrop-blur-md z-10 text-xs font-sans flex flex-col gap-2 mx-auto max-w-md select-text"
                  >
                    <div className="flex items-center justify-between border-b border-neutral-800/60 pb-1.5">
                      <span className="font-bold text-neutral-200 uppercase tracking-widest text-[10px]">Asset Attributes</span>
                      <Calendar className="w-3.5 h-3.5 text-neutral-500" />
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-[10px] text-neutral-300">
                      <div>
                        <span className="text-neutral-500 font-semibold block">DATE TAKEN</span>
                        <span className="font-mono">{formatDate(selectedItem.timestamp)}</span>
                      </div>
                      <div>
                        <span className="text-neutral-500 font-semibold block">FILTER INTEGRATION</span>
                        <span className="font-bold text-sky-400">{selectedItem.filterName || 'Original'}</span>
                      </div>
                      {selectedItem.parametersApplied && (
                        <div className="col-span-2 mt-1 py-1 border-t border-neutral-900 select-all">
                          <span className="text-neutral-500 font-semibold block uppercase text-[8px] tracking-wider mb-0.5">Parameters Baked</span>
                          <span className="font-mono text-neutral-400 leading-tight grid grid-cols-3 gap-y-0.5 max-h-[65px] overflow-y-auto">
                            {Object.entries(selectedItem.parametersApplied).map(([key, val]) => (
                              <span key={key}>{key}: <b className="text-white">{typeof val === 'number' ? val.toFixed(2) : val}</b></span>
                            ))}
                          </span>
                        </div>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Modal Actions Bar footer */}
            <div className="p-4 bg-neutral-950 border-t border-neutral-900/60 flex items-center justify-around">
              <button
                onClick={() => onShareItem(selectedItem)}
                className="flex flex-col items-center gap-1.5 p-2 bg-neutral-900/50 rounded-xl hover:bg-neutral-850 text-neutral-400 hover:text-sky-400 transition-all cursor-pointer font-sans text-xs flex-1 max-w-[85px] border border-neutral-800/10 hover:border-sky-950"
              >
                <Share2 className="w-4 h-4" />
                <span className="font-bold tracking-wider uppercase text-[8px]">Share</span>
              </button>

              <button
                onClick={() => onDownloadItem(selectedItem)}
                className="flex flex-col items-center gap-1.5 p-2 bg-neutral-900/50 rounded-xl hover:bg-neutral-850 text-neutral-400 hover:text-emerald-400 transition-all cursor-pointer font-sans text-xs flex-1 max-w-[85px] border border-neutral-800/10 hover:border-emerald-950"
              >
                <Download className="w-4 h-4" />
                <span className="font-bold tracking-wider uppercase text-[8px]">Download</span>
              </button>

              <button
                onClick={() => {
                  onDeleteItem(selectedItem.id);
                  setSelectedItem(null);
                  setShowMetadataInfo(false);
                }}
                className="flex flex-col items-center gap-1.5 p-2 bg-rose-950/20 hover:bg-rose-950/40 rounded-xl text-rose-500 hover:text-rose-400 transition-all cursor-pointer font-sans text-xs flex-1 max-w-[85px] border border-rose-950/20"
              >
                <Trash2 className="w-4 h-4" />
                <span className="font-bold tracking-wider uppercase text-[8px]">Delete</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
