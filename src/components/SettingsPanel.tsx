/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useRef, useState } from 'react';
import { motion } from 'motion/react';
import { 
  Settings, Grid, Sliders, ChevronRight, HardDrive, Download, Upload, 
  Trash2, ShieldCheck, Video, Image, FileCode, Check 
} from 'lucide-react';
import { CameraSettings, CameraFilter } from '../types';

interface SettingsPanelProps {
  settings: CameraSettings;
  filters: CameraFilter[];
  onChangeSettings: (updates: Partial<CameraSettings>) => void;
  onExportBackup: () => void;
  onImportBackup: (backupJson: string) => void;
  onClearCache: () => void;
}

export default function SettingsPanel({
  settings,
  filters,
  onChangeSettings,
  onExportBackup,
  onImportBackup,
  onClearCache
}: SettingsPanelProps) {
  const [activeTab, setActiveTab] = useState<'camera' | 'backup'>('camera');
  const [installPromptStatus, setInstallPromptStatus] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleBackupFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      try {
        const text = await e.target.files[0].text();
        onImportBackup(text);
        setInstallPromptStatus('Imported backup successfully!');
        setTimeout(() => setInstallPromptStatus(null), 3000);
      } catch (err) {
        setInstallPromptStatus('Failed to restory backup file.');
        setTimeout(() => setInstallPromptStatus(null), 3000);
      }
    }
  };

  const triggerUploadFile = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  return (
    <div className="flex flex-col gap-4 text-white h-full max-h-[480px] overflow-hidden select-none font-sans">
      {/* Settings Navigation Bar */}
      <div className="flex items-center justify-between pb-2 border-b border-neutral-800/80">
        <div className="flex bg-neutral-900/60 p-1 rounded-full border border-neutral-800/60">
          <button
            onClick={() => setActiveTab('camera')}
            className={`px-3.5 py-1 text-[10px] font-semibold tracking-wide uppercase rounded-full transition-all cursor-pointer whitespace-nowrap active:scale-95 ${
              activeTab === 'camera' ? 'bg-white text-black shadow' : 'text-neutral-400 hover:text-white'
            }`}
          >
            System Props
          </button>
          <button
            onClick={() => setActiveTab('backup')}
            className={`px-3.5 py-1 text-[10px] font-semibold tracking-wide uppercase rounded-full transition-all cursor-pointer whitespace-nowrap active:scale-95 ${
              activeTab === 'backup' ? 'bg-white text-black shadow' : 'text-neutral-400 hover:text-white'
            }`}
          >
            Backup & Sync
          </button>
        </div>
        <div className="flex items-center gap-1.5 py-0.5 px-2 bg-neutral-900 border border-neutral-800 rounded-full text-[9px] text-green-400 font-bold tracking-wide uppercase">
          <ShieldCheck className="w-3 h-3 text-green-400" />
          Offline Secure
        </div>
      </div>

      {/* Settings Content Screen */}
      <div className="flex-1 overflow-y-auto max-h-[350px] pr-1 custom-scrollbar">
        {activeTab === 'camera' ? (
          /* Profile / Camera Settings List CSS */
          <div className="flex flex-col gap-4">
            {/* Resolution Row */}
            <div className="bg-neutral-900/40 border border-neutral-800/55 p-3 rounded-2xl flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-neutral-200">Capture Core Resolution</span>
                <span className="text-[10px] font-mono text-sky-400 font-bold">{settings.resolution.toUpperCase()}</span>
              </div>
              <div className="grid grid-cols-3 gap-1.5 bg-neutral-950/60 p-1 rounded-xl">
                {(['720p', '1080p', '4k'] as const).map((r) => (
                  <button
                    key={r}
                    onClick={() => onChangeSettings({ resolution: r })}
                    className={`py-1 rounded-lg text-[9px] font-bold text-center tracking-wider uppercase transition-all cursor-pointer active:scale-95 ${
                      settings.resolution === r
                        ? 'bg-white text-black font-extrabold shadow-sm'
                        : 'text-neutral-400 hover:text-white'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>

            {/* Quality Row */}
            <div className="bg-neutral-900/40 border border-neutral-800/55 p-3 rounded-2xl flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-neutral-200">Asset Compression Tier</span>
                <span className="text-[10px] font-mono text-emerald-400 font-bold">{settings.photoQuality.toUpperCase()}</span>
              </div>
              <div className="grid grid-cols-3 gap-1.5 bg-neutral-950/60 p-1 rounded-xl">
                {(['Normal', 'High', 'Raw'] as const).map((q) => (
                  <button
                    key={q}
                    onClick={() => onChangeSettings({ photoQuality: q })}
                    className={`py-1 rounded-lg text-[9px] font-bold text-center tracking-wider uppercase transition-all cursor-pointer active:scale-95 ${
                      settings.photoQuality === q
                        ? 'bg-white text-black font-extrabold shadow-sm'
                        : 'text-neutral-400 hover:text-white'
                    }`}
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>

            {/* Video Record Quality */}
            <div className="bg-neutral-900/40 border border-neutral-800/55 p-3 rounded-2xl flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-neutral-200">Video Framing Rates</span>
                <span className="text-[10px] font-mono text-rose-500 font-bold">{settings.videoQuality.toUpperCase()}</span>
              </div>
              <div className="grid grid-cols-2 gap-1.5 bg-neutral-950/60 p-1 rounded-xl">
                {(['30fps', '60fps'] as const).map((v) => (
                  <button
                    key={v}
                    onClick={() => onChangeSettings({ videoQuality: v })}
                    className={`py-1 rounded-lg text-[9px] font-bold text-center tracking-wider uppercase transition-all cursor-pointer active:scale-95 ${
                      settings.videoQuality === v
                        ? 'bg-white text-black font-extrabold shadow-sm'
                        : 'text-neutral-400 hover:text-white'
                    }`}
                  >
                    {v}
                  </button>
                ))}
              </div>
            </div>

            {/* General Toggles */}
            <div className="bg-neutral-900/40 border border-neutral-800/55 rounded-2xl divide-y divide-neutral-800/40 overflow-hidden">
              {/* HDR Switch */}
              <div className="p-3 flex items-center justify-between">
                <div className="flex flex-col">
                  <span className="text-xs font-bold text-neutral-200">Smart HDR Processing</span>
                  <span className="text-[9px] text-neutral-500 leading-none">Auto exposures alignment overlay</span>
                </div>
                <button
                  onClick={() => onChangeSettings({ enableHdr: !settings.enableHdr })}
                  className={`w-9 h-5 rounded-full p-0.5 transition-all ${
                    settings.enableHdr ? 'bg-green-500' : 'bg-neutral-700'
                  }`}
                >
                  <div
                    className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-all ${
                      settings.enableHdr ? 'translate-x-4' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              {/* Composition Grid */}
              <div className="p-3 flex items-center justify-between">
                <div className="flex flex-col">
                  <span className="text-xs font-bold text-neutral-200">Rule-Of-Thirds Grid</span>
                  <span className="text-[9px] text-neutral-500 leading-none">Displays grid lines on stage</span>
                </div>
                <button
                  onClick={() => onChangeSettings({ enableGrid: !settings.enableGrid })}
                  className={`w-9 h-5 rounded-full p-0.5 transition-all ${
                    settings.enableGrid ? 'bg-green-500' : 'bg-neutral-700'
                  }`}
                >
                  <div
                    className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-all ${
                      settings.enableGrid ? 'translate-x-4' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              {/* Auto Apply Last */}
              <div className="p-3 flex items-center justify-between">
                <div className="flex flex-col">
                  <span className="text-xs font-bold text-neutral-200">Auto Last Filter Memory</span>
                  <span className="text-[9px] text-neutral-500 leading-none">Loads last select on startup</span>
                </div>
                <button
                  onClick={() => onChangeSettings({ autoApplyLastFilter: !settings.autoApplyLastFilter })}
                  className={`w-9 h-5 rounded-full p-0.5 transition-all ${
                    settings.autoApplyLastFilter ? 'bg-green-500' : 'bg-neutral-700'
                  }`}
                >
                  <div
                    className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-all ${
                      settings.autoApplyLastFilter ? 'translate-x-4' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              {/* Default filter loader */}
              <div className="p-3 flex items-center justify-between">
                <div className="flex flex-col">
                  <span className="text-xs font-bold text-neutral-200">Default Filter Preset</span>
                  <span className="text-[9px] text-neutral-500 leading-none">Starting camera profile</span>
                </div>
                <select
                  value={settings.defaultFilterId}
                  onChange={(e) => onChangeSettings({ defaultFilterId: e.target.value })}
                  className="bg-neutral-950 border border-neutral-800 text-neutral-300 font-bold text-[10px] rounded-lg px-2 py-1 focus:outline-none focus:border-neutral-700 max-w-[130px]"
                >
                  {filters.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        ) : (
          /* Backup and Sync panel CSS */
          <div className="flex flex-col gap-4 font-sans text-xs">
            {/* Sync Title Card */}
            <div className="bg-neutral-900/40 border border-neutral-800/55 p-4 rounded-2xl flex flex-col items-center text-center gap-2">
              <HardDrive className="w-8 h-8 text-neutral-400 mb-1" />
              <div className="flex flex-col">
                <span className="text-xs font-bold text-neutral-200">Local and Global Storage Sync</span>
                <span className="text-[9px] text-neutral-500 leading-relaxed max-w-[210px] mx-auto mt-1">
                  XML configurations, filters presets, favorites parameters, and media catalog indexes
                </span>
              </div>
            </div>

            {/* Sync Export button */}
            <button
              onClick={onExportBackup}
              className="flex items-center gap-3 w-full bg-neutral-900/50 hover:bg-neutral-800/80 border border-neutral-800 rounded-2xl p-3.5 transition-all active:scale-98 cursor-pointer text-left"
            >
              <div className="p-1.5 bg-neutral-950 rounded-xl">
                <Download className="w-5 h-5 text-sky-400" />
              </div>
              <div className="flex-1 flex flex-col">
                <span className="font-bold text-xs text-neutral-200">Export Library Backup</span>
                <span className="text-[9px] text-neutral-500 leading-none mt-0.5">Exports all filters into .json file</span>
              </div>
              <ChevronRight className="w-4 h-4 text-neutral-600" />
            </button>

            {/* Sync Import button */}
            <button
              onClick={triggerUploadFile}
              className="flex items-center gap-3 w-full bg-neutral-900/50 hover:bg-neutral-800/80 border border-neutral-800 rounded-2xl p-3.5 transition-all active:scale-98 cursor-pointer text-left"
            >
              <input
                type="file"
                accept=".json"
                ref={fileInputRef}
                onChange={handleBackupFile}
                className="hidden"
              />
              <div className="p-1.5 bg-neutral-950 rounded-xl">
                <Upload className="w-5 h-5 text-emerald-400" />
              </div>
              <div className="flex-1 flex flex-col">
                <span className="font-bold text-xs text-neutral-200">Restore Library Backup</span>
                <span className="text-[9px] text-neutral-500 leading-none mt-0.5">Loads backup from device storage</span>
              </div>
              <ChevronRight className="w-4 h-4 text-neutral-600" />
            </button>

            {/* Delete storage values */}
            <button
              onClick={onClearCache}
              className="flex items-center gap-3 w-full bg-rose-950/15 hover:bg-rose-950/30 border border-rose-950/20 rounded-2xl p-3.5 transition-all active:scale-98 cursor-pointer text-left group"
            >
              <div className="p-1.5 bg-rose-950/30 rounded-xl">
                <Trash2 className="w-5 h-5 text-rose-500" />
              </div>
              <div className="flex-1 flex flex-col">
                <span className="font-bold text-xs text-rose-400 group-hover:text-rose-300">Clean Camera Storage</span>
                <span className="text-[9px] text-rose-900 leading-none mt-0.5">Clears IndexedDB, LocalStorage settings</span>
              </div>
              <ChevronRight className="w-4 h-4 text-rose-900/60" />
            </button>

            {/* Triggered prompts status */}
            {installPromptStatus && (
              <div className="p-2.5 bg-neutral-900 border border-neutral-800 rounded-xl text-center text-[10px] text-yellow-400 font-bold tracking-wide animate-pulse">
                {installPromptStatus}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
