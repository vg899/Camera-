/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { motion } from 'motion/react';
import { Sun, Sliders, Contrast, Eye, Move, RefreshCw, Thermometer, Sparkles } from 'lucide-react';
import { FilterParameters } from '../types';

interface AdjustmentSlidersProps {
  parameters: FilterParameters;
  onChange: (key: keyof FilterParameters, value: number) => void;
  onReset: () => void;
}

export default function AdjustmentSliders({
  parameters,
  onChange,
  onReset
}: AdjustmentSlidersProps) {
  // Config definitions for sliders
  const slidersConfig: Array<{
    key: keyof FilterParameters;
    label: string;
    icon: React.ReactNode;
    min: number;
    max: number;
    step: number;
    unit?: string;
  }> = [
    {
      key: 'exposure',
      label: 'Exposure',
      icon: <Sun className="w-4 h-4 text-amber-400" />,
      min: -2.0,
      max: 2.0,
      step: 0.05,
      unit: ' EV'
    },
    {
      key: 'contrast',
      label: 'Contrast',
      icon: <Contrast className="w-4 h-4 text-emerald-400" />,
      min: 0.5,
      max: 1.5,
      step: 0.02
    },
    {
      key: 'saturation',
      label: 'Saturation',
      icon: <Sliders className="w-4 h-4 text-rose-400" />,
      min: 0.0,
      max: 2.0,
      step: 0.02
    },
    {
      key: 'sharpness',
      label: 'Sharpness',
      icon: <Sparkles className="w-4 h-4 text-sky-400" />,
      min: 0.0,
      max: 2.0,
      step: 0.05
    },
    {
      key: 'brightness',
      label: 'Brightness',
      icon: <Eye className="w-4 h-4 text-yellow-300" />,
      min: 0.5,
      max: 1.5,
      step: 0.02
    },
    {
      key: 'warmth',
      label: 'Warmth',
      icon: <Thermometer className="w-4 h-4 text-orange-400" />,
      min: -50,
      max: 50,
      step: 1
    },
    {
      key: 'tint',
      label: 'Tint',
      icon: <Move className="w-4 h-4 text-fuchsia-400" />,
      min: -50,
      max: 50,
      step: 1
    },
    {
      key: 'highlights',
      label: 'Highlights',
      icon: <Sun className="w-4 h-4 text-blue-300" />,
      min: -100,
      max: 100,
      step: 5
    },
    {
      key: 'shadows',
      label: 'Shadows',
      icon: <Sun className="w-4 h-4 text-indigo-900 fill-indigo-400" />,
      min: -100,
      max: 100,
      step: 5
    },
    {
      key: 'vibrance',
      label: 'Vibrance',
      icon: <Sliders className="w-4 h-4 text-teal-400" />,
      min: 0.0,
      max: 2.0,
      step: 0.02
    },
    {
      key: 'clarity',
      label: 'Clarity',
      icon: <Sliders className="w-4 h-4 text-violet-400" />,
      min: 0.5,
      max: 1.5,
      step: 0.02
    }
  ];

  const getDefaultValue = (key: keyof FilterParameters): number => {
    if (key === 'contrast' || key === 'saturation' || key === 'brightness' || key === 'sharpness' || key === 'vibrance' || key === 'clarity') {
      return 1.0;
    }
    return 0;
  };

  return (
    <div className="flex flex-col gap-4 text-white">
      {/* Header Controls */}
      <div className="flex items-center justify-between pb-2 border-b border-neutral-800/80">
        <span className="text-xs font-semibold tracking-wider text-neutral-400 uppercase">
          CC Computations
        </span>
        <button
          onClick={onReset}
          className="flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold text-neutral-300 hover:text-white bg-neutral-900/60 hover:bg-neutral-800/80 rounded-full border border-neutral-800/65 transition-all active:scale-95 cursor-pointer"
        >
          <RefreshCw className="w-3 h-3" />
          Reset All
        </button>
      </div>

      {/* Sliders List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[190px] overflow-y-auto pr-1 select-none custom-scrollbar">
        {slidersConfig.map((sc) => {
          const value = parameters[sc.key];
          const neutral = getDefaultValue(sc.key);
          const isModified = value !== neutral;

          return (
            <div
              key={sc.key}
              className={`flex flex-col gap-1.5 p-2 rounded-xl transition-all ${
                isModified ? 'bg-neutral-900/40 border border-neutral-800/50' : 'bg-transparent border border-transparent'
              }`}
            >
              <div className="flex items-center justify-between text-xs font-medium">
                <button
                  onClick={() => onChange(sc.key, neutral)}
                  className="flex items-center gap-2 hover:opacity-80 active:scale-95 transition-all text-left group"
                  title="Double tap to reset"
                >
                  <span className="opacity-70 group-hover:opacity-100 transition-opacity">
                    {sc.icon}
                  </span>
                  <span className={`${isModified ? 'text-neutral-200 font-bold' : 'text-neutral-400'}`}>
                    {sc.label}
                  </span>
                </button>
                <span className="font-mono font-bold text-neutral-300">
                  {value > 0 && sc.key === 'exposure' ? `+${value.toFixed(2)}` : value.toFixed(sc.step < 1 ? 2 : 0)}
                  {sc.unit}
                </span>
              </div>

              <div className="flex items-center gap-2 mt-0.5">
                <input
                  type="range"
                  min={sc.min}
                  max={sc.max}
                  step={sc.step}
                  value={value}
                  onChange={(e) => onChange(sc.key, parseFloat(e.target.value))}
                  className="flex-1 h-1.5 bg-neutral-800 rounded-lg appearance-none cursor-pointer accent-white transition-all hover:bg-neutral-700/80"
                  style={{
                    background: `linear-gradient(to right, #404040 0%, #ffffff ${
                      ((value - sc.min) / (sc.max - sc.min)) * 100
                    }%, #262626 ${((value - sc.min) / (sc.max - sc.min)) * 100}%, #262626 100%)`
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
