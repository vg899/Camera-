/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Heart, Search, Sparkles, Filter, ChevronRight, Check } from 'lucide-react';
import { CameraFilter, FilterParameters } from '../types';
import { getCssFilterString } from '../lib/xmlParser';

interface FilterSelectorProps {
  filters: CameraFilter[];
  activeFilterId: string;
  onSelectFilter: (id: string) => void;
  onToggleFavorite: (id: string, e: React.MouseEvent) => void;
}

export default function FilterSelector({
  filters,
  activeFilterId,
  onSelectFilter,
  onToggleFavorite
}: FilterSelectorProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Extract all categories
  const categories = useMemo(() => {
    const list = ['All', 'iPhone', 'Pixel', 'Leica', 'Samsung', 'DSLR', 'Portrait', 'Cinematic', 'Night', 'Custom XML'];
    // Filter down to categories carrying at least one filter or default list
    return list;
  }, [filters]);

  // Filter list matching category and search queries
  const filteredFilters = useMemo(() => {
    return filters.filter((f) => {
      const matchCat = selectedCategory === 'All' || f.category === selectedCategory;
      const matchSearch =
        searchQuery.trim() === '' ||
        f.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        f.category.toLowerCase().includes(searchQuery.toLowerCase());
      return matchCat && matchSearch;
    });
  }, [filters, selectedCategory, searchQuery]);

  return (
    <div className="flex flex-col gap-3 font-sans text-white h-full w-full select-none">
      {/* Search & Categories Bar */}
      <div className="flex flex-col gap-2.5 px-1">
        {/* Search Input */}
        <div className="relative flex items-center">
          <Search className="absolute left-3 w-3.5 h-3.5 text-neutral-500" />
          <input
            type="text"
            placeholder="Search premium presets..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full text-xs bg-neutral-900/60 border border-neutral-800/80 rounded-full py-2 pl-9 pr-4 text-white focus:outline-none focus:border-neutral-600 focus:bg-neutral-900/90 transition-all font-medium placeholder-neutral-500"
          />
        </div>

        {/* Categories Scroller */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1.5 custom-scrollbar pr-2">
          {categories.map((cat) => {
            const isActive = selectedCategory === cat;
            return (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1 text-[11px] font-semibold rounded-full border transition-all cursor-pointer whitespace-nowrap active:scale-95 ${
                  isActive
                    ? 'bg-white text-black border-white shadow-md'
                    : 'bg-neutral-900/50 text-neutral-400 border-neutral-800/80 hover:text-white hover:border-neutral-700'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* Filter Cards Horizontal List */}
      <div className="flex-1 overflow-x-auto flex items-center gap-2.5 pb-2.5 px-1 custom-scrollbar min-h-[95px] pr-4">
        {filteredFilters.length === 0 ? (
          <div className="w-full flex flex-col items-center justify-center p-4 text-neutral-500 border border-dashed border-neutral-800 rounded-2xl">
            <span className="text-[10px] font-semibold uppercase tracking-wider">No Profiles Found</span>
            <span className="text-[9px] mt-0.5">Try changing queries or import XML</span>
          </div>
        ) : (
          filteredFilters.map((f) => {
            const isActive = f.id === activeFilterId;
            const filterCss = getCssFilterString(f.parameters);

            return (
              <motion.div
                key={f.id}
                layoutId={`filter-card-${f.id}`}
                onClick={() => onSelectFilter(f.id)}
                className={`relative flex-shrink-0 w-[80px] h-[95px] rounded-xl overflow-hidden cursor-pointer border transition-all group active:scale-95 ${
                  isActive
                    ? 'border-white ring-1 ring-white shadow-xl scale-[1.02]'
                    : 'border-neutral-800 hover:border-neutral-700 shadow-md'
                }`}
              >
                {/* Simulated Thumbnail Photo Preview */}
                <div 
                  className="absolute inset-0 w-full h-full bg-cover transition-transform duration-300 group-hover:scale-105"
                  style={{
                    backgroundImage: `url('https://images.unsplash.com/photo-1501854140801-50d01698950b?q=80&w=120&auto=format&fit=crop')`,
                    filter: filterCss
                  }}
                />
                
                {/* Dark Vignette Overlay */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent pointer-events-none" />

                {/* Favorite Icon */}
                <button
                  onClick={(e) => onToggleFavorite(f.id, e)}
                  className="absolute top-1 right-1 p-1 rounded-full bg-black/60 filter backdrop-blur-sm transition-all text-neutral-400 hover:text-rose-500 hover:scale-110"
                >
                  <Heart
                    className={`w-2.5 h-2.5 ${f.isFavorite ? 'text-rose-500 fill-rose-500' : 'text-neutral-400'}`}
                  />
                </button>

                {/* Selected Dot / Check Ring */}
                {isActive && (
                  <div className="absolute top-1 left-1 bg-white p-0.5 rounded-full shadow-inner">
                    <Check className="w-2 h-2 text-black stroke-[3.5]" />
                  </div>
                )}

                {/* Category tag */}
                <div className="absolute bottom-6 left-1.5 py-0.5 px-1 bg-black/50 filter backdrop-blur-[2px] rounded text-[7px] font-bold text-sky-400 tracking-wide pointer-events-none uppercase scale-90 origin-left">
                  {f.category}
                </div>

                {/* Filter Name label */}
                <div className="absolute bottom-1.5 left-1.5 right-1.5 pointer-events-none">
                  <p className="text-[9px] font-bold tracking-tight truncate leading-none text-white whitespace-nowrap drop-shadow-md">
                    {f.name}
                  </p>
                </div>
              </motion.div>
            );
          })
        )}
      </div>
    </div>
  );
}
