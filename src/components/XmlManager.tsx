/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef } from 'react';
import { motion } from 'motion/react';
import { FileCode, UploadCloud, AlertCircle, CheckCircle2, Trash2 } from 'lucide-react';
import { CameraFilter } from '../types';
import { parseXmlFilter } from '../lib/xmlParser';

interface XmlManagerProps {
  onImportFilter: (filter: CameraFilter) => void;
  onClearCustomFilters: () => void;
  importedCount: number;
}

export default function XmlManager({
  onImportFilter,
  onClearCustomFilters,
  importedCount
}: XmlManagerProps) {
  const [dragActive, setDragActive] = useState(false);
  const [importStatus, setImportStatus] = useState<{ text: string; type: 'success' | 'error' | null }>({
    text: '',
    type: null
  });
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const processXmlFile = async (file: File) => {
    if (!file.name.endsWith('.xml') && !file.name.endsWith('.xmp')) {
      setImportStatus({
        text: 'Only .xml or .xmp files are accepted.',
        type: 'error'
      });
      return;
    }

    try {
      const text = await file.text();
      const parsedFilter = parseXmlFilter(text, file.name);
      onImportFilter(parsedFilter);
      setImportStatus({
        text: `Successfully imported "${parsedFilter.name}"!`,
        type: 'success'
      });
    } catch (err) {
      setImportStatus({
        text: err instanceof Error ? err.message : 'Error reading XML file',
        type: 'error'
      });
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      processXmlFile(file);
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      processXmlFile(file);
    }
  };

  const triggerFileBrowser = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  return (
    <div className="flex flex-col gap-3.5 text-white">
      {/* Header Info */}
      <div className="flex items-center justify-between pb-2 border-b border-neutral-800/80">
        <div className="flex items-center gap-1.5">
          <FileCode className="w-4 h-4 text-sky-400" />
          <span className="text-xs font-semibold tracking-wider text-neutral-400 uppercase">
            XML Filter Processor
          </span>
        </div>
        {importedCount > 0 && (
          <button
            onClick={onClearCustomFilters}
            className="flex items-center gap-1 px-2.5 py-0.5 text-[10px] font-semibold text-rose-400 hover:text-white bg-rose-950/20 hover:bg-rose-900/40 rounded-full border border-rose-900/35 transition-all cursor-pointer"
          >
            <Trash2 className="w-3 h-3" />
            Clear Library ({importedCount})
          </button>
        )}
      </div>

      {/* Drag & Drop Main Zone */}
      <div
        onDragEnter={handleDrag}
        onDragOver={handleDrag}
        onDragLeave={handleDrag}
        onDrop={handleDrop}
        onClick={triggerFileBrowser}
        className={`relative flex flex-col items-center justify-center border-2 border-dashed rounded-2xl py-6 px-4 cursor-pointer text-center transition-all min-h-[110px] select-none ${
          dragActive
            ? 'border-white bg-neutral-900/70 scale-[0.99]'
            : 'border-neutral-800 hover:border-neutral-700 bg-neutral-950/30'
        }`}
      >
        <input
          type="file"
          accept=".xml,.xmp"
          ref={fileInputRef}
          onChange={handleFileInputChange}
          className="hidden"
        />

        <UploadCloud className={`w-8 h-8 mb-2 transition-all ${dragActive ? 'text-white scale-110' : 'text-neutral-500'}`} />
        
        <p className="text-[11px] font-medium text-neutral-300">
          <span className="font-bold text-white hover:underline">Click to browse</span> or drag and drop filter XML
        </p>
        <p className="text-[9px] text-neutral-500 mt-1 max-w-[210px] leading-tight">
          Supports GCam profiles & Lightroom standard XMP Preset XML format
        </p>
      </div>

      {/* Status Indicators */}
      {importStatus.type && (
        <div
          className={`flex items-start gap-2 p-2.5 rounded-xl border text-[10px] leading-relaxed select-none ${
            importStatus.type === 'success'
              ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
              : 'bg-rose-500/10 border-rose-500/20 text-rose-300'
          }`}
        >
          {importStatus.type === 'success' ? (
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-emerald-400" />
          ) : (
            <AlertCircle className="w-3.5 h-3.5 shrink-0 text-rose-400" />
          )}
          <span className="flex-1 font-sans">{importStatus.text}</span>
        </div>
      )}
    </div>
  );
}
