/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Camera, Video, Settings as SettingsIcon, Sliders as SlidersIcon, 
  FileCode, Image as ImageIcon, Heart, Zap, RefreshCw, Grid, LayoutGrid, AlertCircle
} from 'lucide-react';

import { ActiveMode, CameraFilter, CameraSettings, FilterParameters, GalleryItem } from './types';
import { getFilters, saveFilter, deleteFilter as dbDeleteFilter, getGalleryItems, saveGalleryItem, deleteGalleryItem as dbDeleteGalleryItem, getAppSetting, saveAppSetting } from './db';
import { getCssFilterString, createBackupString, restoreBackup } from './lib/xmlParser';

// Sub-components
import DynamicIsland from './components/DynamicIsland';
import CameraView from './components/CameraView';
import FilterSelector from './components/FilterSelector';
import AdjustmentSliders from './components/AdjustmentSliders';
import XmlManager from './components/XmlManager';
import GalleryView from './components/GalleryView';
import SettingsPanel from './components/SettingsPanel';

// Built-in standard computational presets
const BUILT_IN_FILTERS: CameraFilter[] = [
  {
    id: 'ios_vivid',
    name: 'iOS Vivid',
    category: 'iPhone',
    dateAdded: '2026-06-23T00:00:00.000Z',
    isFavorite: true,
    parameters: { exposure: 0.05, contrast: 1.15, saturation: 1.25, brightness: 1.0, warmth: 3, tint: 0, highlights: 5, shadows: -5, sharpness: 1.2, vibrance: 1.1, clarity: 1.0 }
  },
  {
    id: 'ios_vivid_warm',
    name: 'iOS Vivid Warm',
    category: 'iPhone',
    dateAdded: '2026-06-23T00:00:00.000Z',
    isFavorite: false,
    parameters: { exposure: 0.05, contrast: 1.1, saturation: 1.2, brightness: 1.0, warmth: 14, tint: 2, highlights: 5, shadows: -5, sharpness: 1.1, vibrance: 1.0, clarity: 1.0 }
  },
  {
    id: 'ios_vivid_cool',
    name: 'iOS Vivid Cool',
    category: 'iPhone',
    dateAdded: '2026-06-23T00:00:00.000Z',
    isFavorite: false,
    parameters: { exposure: 0.05, contrast: 1.1, saturation: 1.15, brightness: 1.0, warmth: -12, tint: -2, highlights: 5, shadows: -5, sharpness: 1.1, vibrance: 1.05, clarity: 1.0 }
  },
  {
    id: 'pixel_hdr',
    name: 'Pixel HDR Pro',
    category: 'Pixel',
    dateAdded: '2026-06-23T00:00:00.000Z',
    isFavorite: true,
    parameters: { exposure: 0.0, contrast: 1.2, saturation: 1.12, brightness: 1.0, warmth: -2, tint: -2, highlights: -25, shadows: 30, sharpness: 1.45, vibrance: 1.2, clarity: 1.2 }
  },
  {
    id: 'leica_monochrom',
    name: 'Leica Monochrom',
    category: 'Leica',
    dateAdded: '2026-06-23T00:00:00.000Z',
    isFavorite: true,
    parameters: { exposure: -0.05, contrast: 1.45, saturation: 0, brightness: 0.95, warmth: 0, tint: 0, highlights: -10, shadows: 15, sharpness: 1.3, vibrance: 0, clarity: 1.15 }
  },
  {
    id: 'leica_m3_color',
    name: 'Leica M3 Color',
    category: 'Leica',
    dateAdded: '2026-06-23T00:00:00.000Z',
    isFavorite: false,
    parameters: { exposure: 0.1, contrast: 1.1, saturation: 0.9, brightness: 1.0, warmth: 15, tint: 4, highlights: 10, shadows: -5, sharpness: 1.2, vibrance: 1.0, clarity: 1.1 }
  },
  {
    id: 'samsung_ultra',
    name: 'Samsung Vibrant',
    category: 'Samsung',
    dateAdded: '2026-06-23T00:00:00.000Z',
    isFavorite: false,
    parameters: { exposure: 0.1, contrast: 1.12, saturation: 1.35, brightness: 1.05, warmth: 4, tint: 0, highlights: 10, shadows: 5, sharpness: 1.25, vibrance: 1.3, clarity: 1.05 }
  },
  {
    id: 'hollywood_cinematic',
    name: 'Hollywood Teal/Orange',
    category: 'Cinematic',
    dateAdded: '2026-06-23T00:00:00.000Z',
    isFavorite: true,
    parameters: { exposure: -0.05, contrast: 1.25, saturation: 1.05, brightness: 0.98, warmth: 10, tint: -6, highlights: -10, shadows: -15, sharpness: 1.1, vibrance: 1.1, clarity: 1.1 }
  },
  {
    id: 'ios_portrait',
    name: 'iOS Portrait Studio',
    category: 'Portrait',
    dateAdded: '2026-06-23T00:00:00.000Z',
    isFavorite: false,
    parameters: { exposure: 0.12, contrast: 1.05, saturation: 1.0, brightness: 1.04, warmth: 6, tint: 3, highlights: 15, shadows: 10, sharpness: 1.0, vibrance: 1.05, clarity: 0.85 }
  },
  {
    id: 'atmospheric_night',
    name: 'Atmospheric Night',
    category: 'Night',
    dateAdded: '2026-06-23T00:00:00.000Z',
    isFavorite: false,
    parameters: { exposure: 0.35, contrast: 1.3, saturation: 1.1, brightness: 1.1, warmth: -12, tint: 5, highlights: -25, shadows: 35, sharpness: 1.2, vibrance: 1.1, clarity: 1.1 }
  }
];

const DEFAULT_SETTINGS: CameraSettings = {
  resolution: '1080p',
  photoQuality: 'High',
  videoQuality: '60fps',
  enableHdr: true,
  enableGrid: false,
  autoApplyLastFilter: true,
  defaultFilterId: 'ios_vivid'
};

const DEFAULT_PARAMETERS: FilterParameters = {
  exposure: 0,
  contrast: 1.0,
  saturation: 1.0,
  brightness: 1.0,
  warmth: 0,
  tint: 0,
  highlights: 0,
  shadows: 0,
  sharpness: 1.0,
  vibrance: 1.0,
  clarity: 1.0
};

export default function App() {
  const [activeMode, setActiveMode] = useState<ActiveMode>('PHOTO');
  const [activeFilterId, setActiveFilterId] = useState<string>('ios_vivid');
  const [filters, setFilters] = useState<CameraFilter[]>(BUILT_IN_FILTERS);
  const [settings, setSettings] = useState<CameraSettings>(DEFAULT_SETTINGS);
  
  // Real-time custom adjustment parameters
  const [customParameters, setCustomParameters] = useState<FilterParameters>(DEFAULT_PARAMETERS);

  // Gallery items loaded from IndexedDB
  const [galleryItems, setGalleryItems] = useState<GalleryItem[]>([]);
  
  // UI Tabs / Overlays switches
  const [activeTab, setActiveTab] = useState<'filter' | 'adjust' | 'xml' | 'gallery' | 'settings' | null>(null);

  // Dynamic Island state
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [toastMessage, setToastMessage] = useState<{ text: string; type: 'success' | 'info' | 'error' } | null>(null);

  const recordingIntervalRef = useRef<number | null>(null);

  // On mount: load database files
  useEffect(() => {
    loadDatabasePayload();
  }, []);

  const loadDatabasePayload = async () => {
    try {
      // 1. Settings
      const savedSettings = await getAppSetting<CameraSettings>('camera_settings', DEFAULT_SETTINGS);
      setSettings(savedSettings);

      // 2. Custom XML Filters
      const savedCustomFilters = await getFilters();
      const loadedFilters = [...BUILT_IN_FILTERS, ...savedCustomFilters];
      setFilters(loadedFilters);

      // Determine default starting filter
      if (savedSettings.autoApplyLastFilter) {
        const lastSelected = await getAppSetting<string>('last_selected_filter_id', savedSettings.defaultFilterId);
        const exists = loadedFilters.some(f => f.id === lastSelected);
        const actualStartId = exists ? lastSelected : savedSettings.defaultFilterId;
        setActiveFilterId(actualStartId);
      } else {
        setActiveFilterId(savedSettings.defaultFilterId);
      }

      // 3. Gallery
      const savedGallery = await getGalleryItems();
      setGalleryItems(savedGallery);

    } catch (e) {
      console.error('Error loading database payload', e);
      triggerToast('Database initialization failed. Offline mode active.', 'error');
    }
  };

  // Toast alert trigger
  const triggerToast = (text: string, type: 'success' | 'info' | 'error' = 'info') => {
    setToastMessage({ text, type });
  };

  // Keep live adjustments synced when selected filter changes
  const activeFilter = useMemo(() => {
    const found = filters.find((f) => f.id === activeFilterId);
    return found || BUILT_IN_FILTERS[0];
  }, [filters, activeFilterId]);

  useEffect(() => {
    if (activeFilter) {
      setCustomParameters({ ...activeFilter.parameters });
      if (settings.autoApplyLastFilter) {
        saveAppSetting('last_selected_filter_id', activeFilter.id);
      }
    }
  }, [activeFilterId, filters]);

  // Handle Recording timer loop
  useEffect(() => {
    if (isRecording) {
      recordingIntervalRef.current = window.setInterval(() => {
        setRecordingSeconds((prev) => prev + 1);
      }, 1000);
    } else {
      if (recordingIntervalRef.current) {
        clearInterval(recordingIntervalRef.current);
      }
      setRecordingSeconds(0);
    }
    return () => {
      if (recordingIntervalRef.current) {
        clearInterval(recordingIntervalRef.current);
      }
    };
  }, [isRecording]);

  // Adjustments handling
  const handleAdjustmentChange = (key: keyof FilterParameters, value: number) => {
    setCustomParameters((prev) => ({
      ...prev,
      [key]: value
    }));
  };

  const handleResetAdjustments = () => {
    if (activeFilter) {
      setCustomParameters({ ...activeFilter.parameters });
      triggerToast('Custom adjustments reset.', 'success');
    }
  };

  // XML Import callback
  const handleImportFilter = async (newFilter: CameraFilter) => {
    try {
      // Save to IndexedDB
      await saveFilter(newFilter);
      // Reload matching lists
      const currentCustom = await getFilters();
      setFilters([...BUILT_IN_FILTERS, ...currentCustom]);
      setActiveFilterId(newFilter.id);
      triggerToast(`Imported ${newFilter.name} from XML!`, 'success');
    } catch (e) {
      triggerToast('Corrupt XML or parsing failure.', 'error');
    }
  };

  const handleClearCustomFilters = async () => {
    try {
      const customFilters = filters.filter((f) => f.isCustomXml);
      for (const f of customFilters) {
        await dbDeleteFilter(f.id);
      }
      const loadedFilters = [...BUILT_IN_FILTERS];
      setFilters(loadedFilters);
      setActiveFilterId('ios_vivid');
      triggerToast('Custom XML presets purged.', 'success');
    } catch (e) {
      triggerToast('Clear cache failed.', 'error');
    }
  };

  // Favorites logic
  const handleToggleFavorite = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = filters.map((f) => {
      if (f.id === id) {
        const isFav = !f.isFavorite;
        // If it's custom XML, save the state to IndexedDB too
        if (f.isCustomXml) {
          saveFilter({ ...f, isFavorite: isFav });
        }
        return { ...f, isFavorite: isFav };
      }
      return f;
    });
    setFilters(updated);
    
    const target = updated.find(f => f.id === id);
    if (target) {
      if (target.isFavorite) {
        triggerToast(`Added ${target.name} to Favorites!`, 'success');
      } else {
        triggerToast(`Removed ${target.name} from Favorites.`, 'info');
      }
    }
  };

  // Photo capturing callback
  const handleCapturePhoto = async (canvas: HTMLCanvasElement) => {
    try {
      // Shutter haptics animation sound simulation
      if (navigator.vibrate) {
        navigator.vibrate([15, 30, 15]);
      }

      // Convert captured canvas framework to Blob / Image URL format
      const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
      
      const newItem: GalleryItem = {
        id: `photo_${Date.now()}`,
        type: 'photo',
        url: dataUrl,
        timestamp: new Date().toISOString(),
        filterId: activeFilterId,
        filterName: activeFilter.name,
        parametersApplied: { ...customParameters },
        width: canvas.width,
        height: canvas.height
      };

      await saveGalleryItem(newItem);
      const items = await getGalleryItems();
      setGalleryItems(items);
      triggerToast('Photo snapshot saved to Gallery!', 'success');

    } catch (e) {
      console.error(e);
      triggerToast('Snapshot failed to write cache.', 'error');
    }
  };

  // Video capturing callback
  const handleCaptureVideo = async (blobUrl: string, duration: number) => {
    try {
      const newItem: GalleryItem = {
        id: `video_${Date.now()}`,
        type: 'video',
        url: blobUrl,
        timestamp: new Date().toISOString(),
        filterId: activeFilterId,
        filterName: activeFilter.name,
        parametersApplied: { ...customParameters },
        duration: duration
      };

      await saveGalleryItem(newItem);
      const items = await getGalleryItems();
      setGalleryItems(items);
      triggerToast('Video recorded and indexed!', 'success');
    } catch (e) {
      triggerToast('Video failed to save.', 'error');
    }
  };

  // Gallery actions
  const handleDeleteGalleryItem = async (id: string) => {
    try {
      await dbDeleteGalleryItem(id);
      const items = await getGalleryItems();
      setGalleryItems(items);
      triggerToast('Captured Asset removed.', 'success');
    } catch (e) {
      triggerToast('Failed to delete asset.', 'error');
    }
  };

  const handleDownloadGalleryItem = (item: GalleryItem) => {
    try {
      const link = document.createElement('a');
      link.href = item.url;
      link.download = item.type === 'photo' ? `${item.id}.jpg` : `${item.id}.webm`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      triggerToast('Asset downloaded locally!', 'success');
    } catch (e) {
      triggerToast('Download failed.', 'error');
    }
  };

  const handleShareGalleryItem = async (item: GalleryItem) => {
    try {
      if (navigator.share) {
        // Fetch blob from blobUrl/dataUrl
        const res = await fetch(item.url);
        const blob = await res.blob();
        const file = new File([blob], `${item.id}.jpg`, { type: blob.type });

        await navigator.share({
          files: [file],
          title: `iPhone Camera Computational Filter`,
          text: `Captured using the computational filter: ${item.filterName || 'Original'}`
        });
        triggerToast('Shared successfully!', 'success');
      } else {
        // Fallback copy to clipboard link
        navigator.clipboard.writeText(item.url);
        triggerToast('Asset URL code copied to clipboard!', 'success');
      }
    } catch (e) {
      console.warn('Share rejected or unavailable:', e);
      triggerToast('Simulated share: copied asset URL code', 'info');
    }
  };

  // Settings Panel Callback
  const handleSettingsChange = (updates: Partial<CameraSettings>) => {
    const nextSettings = { ...settings, ...updates };
    setSettings(nextSettings);
    saveAppSetting('camera_settings', nextSettings);
    triggerToast('Attributes updated.', 'success');
  };

  const handleExportBackup = () => {
    try {
      const customOnes = filters.filter((f) => f.isCustomXml);
      const payloadString = createBackupString(customOnes);

      const blob = new Blob([payloadString], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `xml_filter_studio_backup_${Date.now()}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      triggerToast('Backup JSON file exported!', 'success');
    } catch (e) {
      triggerToast('Export sync failed.', 'error');
    }
  };

  const handleImportBackup = async (backupJson: string) => {
    try {
      const restored = restoreBackup(backupJson);
      for (const f of restored) {
        await saveFilter(f);
      }
      const savedCustomFilters = await getFilters();
      setFilters([...BUILT_IN_FILTERS, ...savedCustomFilters]);
      triggerToast(`Restored ${restored.length} custom XML presets!`, 'success');
    } catch (err) {
      triggerToast(err instanceof Error ? err.message : 'Invalid backup restore.', 'error');
    }
  };

  const handleClearAppCache = async () => {
    if (window.confirm('Clear all Captured Gallery photos/videos and custom XML presets? This cannot be undone.')) {
      try {
        try {
          localStorage.clear();
        } catch (storageErr) {
          console.warn('LocalStorage clear blocked or unavailable:', storageErr);
        }

        if (typeof indexedDB !== 'undefined' && indexedDB) {
          if (typeof indexedDB.databases === 'function') {
            const dbs = await indexedDB.databases();
            for (const db of dbs) {
              if (db.name) {
                try {
                  indexedDB.deleteDatabase(db.name);
                } catch (delError) {
                  console.warn(`Failed to delete database ${db.name}:`, delError);
                }
              }
            }
          } else {
            try {
              indexedDB.deleteDatabase('iPhoneCameraStudioDB');
            } catch (delError) {
              console.warn('Failed to delete iPhoneCameraStudioDB:', delError);
            }
          }
        }

        triggerToast('Cache wiped, restarting camera...', 'info');
        setTimeout(() => {
          try {
            window.location.reload();
          } catch (reloadErr) {
            console.warn('Reload blocked or unsupported:', reloadErr);
          }
        }, 1500);
      } catch (e) {
        triggerToast('Wipe sync failed.', 'error');
      }
    }
  };

  // Trigger snapshot via hidden click in CameraView component
  const triggerSnapshot = () => {
    const triggerBtn = document.getElementById('hidden-trigger-capture-btn');
    if (triggerBtn) {
      triggerBtn.click();
    }
  };

  // Get last photo taken for the thumbnail on bottom left
  const lastPhotoThumbnail = useMemo(() => {
    const photosOnly = galleryItems.filter(item => item.type === 'photo');
    return photosOnly.length > 0 ? photosOnly[0].url : 'https://images.unsplash.com/photo-1501854140801-50d01698950b?q=80&w=80&auto=format&fit=crop';
  }, [galleryItems]);

  return (
    <div className="min-h-screen bg-black text-white flex flex-col items-center justify-center p-0.5 sm:p-4 overflow-x-hidden font-sans relative antialiased md:py-6 selection:bg-neutral-800">
      {/* BACKGROUND AMBIENT GLOWS */}
      <div className="absolute top-[20%] left-1/2 transform -translate-x-1/2 w-[280px] h-[280px] bg-sky-500/10 blur-[90px] rounded-full pointer-events-none" />
      <div className="absolute bottom-[20%] left-1/3 transform -translate-x-1/2 w-[340px] h-[340px] bg-rose-500/5 blur-[120px] rounded-full pointer-events-none" />

      {/* LUXURY IPHONE HARDWARE MOCK SHELL */}
      <div className="relative w-full max-w-[430px] min-h-[100vh] sm:min-h-[810px] bg-neutral-950 rounded-none sm:rounded-[55px] shadow-2xl border-0 sm:border-[8px] border-neutral-900 overflow-hidden flex flex-col sm:aspect-[9/19.5]">
        
        {/* IPHONE CAMERA BAR / DYNAMIC ISLAND SPACE CONTAINER */}
        <div className="h-14 w-full bg-black relative flex items-center justify-center shrink-0">
          {/* Dynamic Island Floating Capsule */}
          <DynamicIsland 
            activeMode={activeMode}
            isRecording={isRecording}
            recordingSeconds={recordingSeconds}
            toastMessage={toastMessage}
            flashMode={settings.enableHdr ? 'HDR ON' : 'OFF'}
          />

          {/* iOS Time indicators corner */}
          <span className="absolute left-6 text-neutral-400 font-bold font-mono text-[11px] leading-none tracking-tight pointer-events-none">
            09:41
          </span>

          {/* iOS Battery signals corner */}
          <div className="absolute right-6 flex items-center gap-1.5 text-neutral-400 text-[10px] pointer-events-none font-bold">
            <span>5G</span>
            <div className="w-5 h-2.5 bg-neutral-800 border border-neutral-700 rounded-sm relative p-0.5 flex items-center">
              <div className="bg-white h-full w-[80%] rounded-2xs" />
            </div>
          </div>
        </div>

        {/* MAIN DISPLAY VIEWPORT STAGE */}
        <div className="flex-1 w-full relative flex flex-col overflow-hidden bg-black px-3.5 pt-1 pb-2">
          
          {/* Live Camera View Box - taking up majority scale */}
          <div className="flex-1 rounded-3xl overflow-hidden relative shadow-lg">
            <CameraView 
              activeMode={activeMode}
              parameters={customParameters}
              settings={settings}
              activeFilterName={activeFilter.name}
              isRecording={isRecording}
              onStartRecording={() => setIsRecording(true)}
              onStopRecording={() => setIsRecording(false)}
              onCapturePhoto={handleCapturePhoto}
              onCaptureVideo={handleCaptureVideo}
            />
          </div>

          {/* CAMERA MODE SWITCHER DIALS SLIDER */}
          <div className="h-10 mt-2 flex items-center justify-center relative select-none">
            <div className="flex overflow-x-auto gap-5 px-6 pb-1.5 scrollbar-none snap-x snap-mandatory max-w-full justify-start sm:justify-center">
              {(['PHOTO', 'VIDEO', 'PORTRAIT', 'NIGHT', 'CINEMATIC'] as ActiveMode[]).map((mode) => {
                const isActive = mode === activeMode;
                return (
                  <button
                    key={mode}
                    onClick={() => {
                      if (isRecording) {
                        triggerToast('Please stop video recording first.', 'info');
                        return;
                      }
                      setActiveMode(mode);
                      if (navigator.vibrate) {
                        navigator.vibrate(10);
                      }
                    }}
                    className={`snap-center shrink-0 transition-all font-sans text-[10px] font-extrabold tracking-widest lowercase pointer-events-auto cursor-pointer flex flex-col items-center gap-1 uppercase ${
                      isActive ? 'text-yellow-400 drop-shadow-md scale-105' : 'text-neutral-500 hover:text-neutral-300'
                    }`}
                  >
                    <span>{mode}</span>
                    {isActive && (
                      <motion.div
                        layoutId="active-mode-dot"
                        className="w-1.5 h-1.5 bg-yellow-400 rounded-full"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* DYNAMIC SUB PANELS INJECTABLE SLIDER DRAWER SCREEN */}
          <AnimatePresence>
            {activeTab && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ type: 'spring', damping: 26, stiffness: 220 }}
                className="overflow-hidden bg-neutral-950/95 border border-neutral-900 rounded-3xl p-4 mt-2 filter backdrop-blur-xl shrink-0 z-40 max-h-[295px] flex flex-col justify-between"
              >
                {activeTab === 'filter' && (
                  <FilterSelector 
                    filters={filters}
                    activeFilterId={activeFilterId}
                    onSelectFilter={setActiveFilterId}
                    onToggleFavorite={handleToggleFavorite}
                  />
                )}

                {activeTab === 'adjust' && (
                  <AdjustmentSliders 
                    parameters={customParameters}
                    onChange={handleAdjustmentChange}
                    onReset={handleResetAdjustments}
                  />
                )}

                {activeTab === 'xml' && (
                  <XmlManager 
                    onImportFilter={handleImportFilter}
                    onClearCustomFilters={handleClearCustomFilters}
                    importedCount={filters.filter(f => f.isCustomXml).length}
                  />
                )}

                {activeTab === 'gallery' && (
                  <GalleryView 
                    items={galleryItems}
                    onDeleteItem={handleDeleteGalleryItem}
                    onDownloadItem={handleDownloadGalleryItem}
                    onShareItem={handleShareGalleryItem}
                  />
                )}

                {activeTab === 'settings' && (
                  <SettingsPanel 
                    settings={settings}
                    filters={filters}
                    onChangeSettings={handleSettingsChange}
                    onExportBackup={handleExportBackup}
                    onImportBackup={handleImportBackup}
                    onClearCache={handleClearAppCache}
                  />
                )}
              </motion.div>
            )}
          </AnimatePresence>

          {/* PRIMARY CONTROL SHUTTER BAR FOOTER */}
          <div className="h-24 shrink-0 mt-2.5 flex items-center justify-between px-3 relative select-none">
            
            {/* GALLERY LAUNCHER THUMBNAIL (LOWER LEFT) */}
            <button
              onClick={() => setActiveTab(activeTab === 'gallery' ? null : 'gallery')}
              className="w-11 h-11 rounded-full overflow-hidden border-2 border-neutral-800/80 hover:border-neutral-700/80 active:scale-90 transition-all shadow-md bg-neutral-900 cursor-pointer text-neutral-300 flex items-center justify-center relative scale-100"
            >
              <img 
                src={lastPhotoThumbnail} 
                className="w-full h-full object-cover" 
                alt="Latest asset preview" 
              />
              <div className="absolute inset-x-0 bottom-0 py-0.5 bg-black/60 text-[7px] font-bold text-center uppercase tracking-normal">
                Gallery
              </div>
            </button>

            {/* MAIN SHUTTER TRIGGER RING (CENTER) */}
            <div className="flex items-center justify-center w-20 h-20 select-none">
              <button
                onClick={() => {
                  if (activeMode === 'VIDEO' || activeMode === 'CINEMATIC') {
                    // Start or stop recording
                    if (isRecording) {
                      setIsRecording(false);
                    } else {
                      setIsRecording(true);
                    }
                  } else {
                    // Capture photo instant snap
                    triggerSnapshot();
                  }
                }}
                className={`relative w-16 h-16 rounded-full flex items-center justify-center cursor-pointer transition-all active:scale-95 border-4 ${
                  isRecording 
                    ? 'border-red-500/20 shadow-lg' 
                    : activeMode === 'VIDEO' || activeMode === 'CINEMATIC' 
                      ? 'border-white/90 shadow' 
                      : 'border-white/90 shadow'
                }`}
              >
                {activeMode === 'VIDEO' || activeMode === 'CINEMATIC' ? (
                  /* Video Red Pill button indicator */
                  <div className={`transition-all bg-red-600 ${isRecording ? 'w-6 h-6 rounded-lg' : 'w-11 h-11 rounded-full'}`} />
                ) : (
                  /* Standard white photo circle triggers */
                  <div className="w-11 h-11 bg-white rounded-full border-2 border-black/10 active:bg-neutral-200 transition-colors" />
                )}
              </button>
            </div>

            {/* XML IMPORT ACCESS FLYOUT BUTTON (LOWER RIGHT) */}
            <button
              onClick={() => setActiveTab(activeTab === 'xml' ? null : 'xml')}
              className={`w-11 h-11 rounded-full flex flex-col items-center justify-center gap-0.5 border transition-all active:scale-90 cursor-pointer shadow-md ${
                activeTab === 'xml'
                  ? 'bg-white text-black border-white'
                  : 'bg-neutral-900 border-neutral-800 text-neutral-300 hover:text-white'
              }`}
            >
              <FileCode className="w-4 h-4" />
              <span className="text-[7.5px] font-bold tracking-tight uppercase leading-none mt-0.5">XML</span>
            </button>

          </div>

          {/* LOWER PANEL MENU SWITCHERS TABS ROW */}
          <div className="py-2.5 filter backdrop-blur-md rounded-full mt-1.5 border border-neutral-900 bg-neutral-950/80 shrink-0 grid grid-cols-3 justify-center text-center items-center divide-x divide-neutral-900/60 select-none">
            {/* Filter Slider Switcher */}
            <button
              onClick={() => setActiveTab(activeTab === 'filter' ? null : 'filter')}
              className={`flex flex-col items-center gap-1 cursor-pointer transition-all text-xs font-semibold ${
                activeTab === 'filter' ? 'text-yellow-400' : 'text-neutral-400 hover:text-neutral-200'
              }`}
            >
              <LayoutGrid className="w-4 h-4" />
              <span className="text-[9px] font-bold tracking-wide uppercase leading-none">LUT Presets</span>
            </button>

            {/* Custom adjustment dials */}
            <button
              onClick={() => setActiveTab(activeTab === 'adjust' ? null : 'adjust')}
              className={`flex flex-col items-center gap-1 cursor-pointer transition-all text-xs font-semibold ${
                activeTab === 'adjust' ? 'text-yellow-400' : 'text-neutral-400 hover:text-neutral-200'
              }`}
            >
              <SlidersIcon className="w-4 h-4" />
              <span className="text-[9px] font-bold tracking-wide uppercase leading-none">Computational</span>
            </button>

            {/* Settings togglers */}
            <button
              onClick={() => setActiveTab(activeTab === 'settings' ? null : 'settings')}
              className={`flex flex-col items-center gap-1 cursor-pointer transition-all text-xs font-semibold ${
                activeTab === 'settings' ? 'text-yellow-400' : 'text-neutral-400 hover:text-neutral-200'
              }`}
            >
              <SettingsIcon className="w-4 h-4" />
              <span className="text-[9px] font-bold tracking-wide uppercase leading-none">Attributes</span>
            </button>
          </div>

        </div>

        {/* BOTTOM HOME INDICATOR FLOATING BAR */}
        <div className="h-6 w-full bg-black relative flex items-center justify-center shrink-0">
          <div className="w-32 h-1 bg-neutral-700/60 rounded-full" />
        </div>

      </div>
    </div>
  );
}
