/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface FilterParameters {
  exposure: number;     // -100 to 100 or -1.0 to 1.0
  contrast: number;     // 0.5 to 1.5 or scale
  saturation: number;   // 0 to 2.0
  brightness: number;   // 0.5 to 1.5
  warmth: number;       // -50 to 50 (temperature)
  tint: number;         // -50 to 50
  highlights: number;   // -100 to 100
  shadows: number;      // -100 to 100
  sharpness: number;    // 0 to 2.0 (rendered via CSS-like contrast or svg-convolution / canvas)
  vibrance: number;     // -100 to 100
  clarity: number;      // -100 to 100
}

export interface CameraFilter {
  id: string;
  name: string;
  category: string;
  author?: string;
  dateAdded: string; // ISO String
  isFavorite: boolean;
  parameters: FilterParameters;
  isCustomXml?: boolean;
  rawXml?: string;
}

export interface GalleryItem {
  id: string;
  type: 'photo' | 'video';
  url: string; // data URL or blob URL
  blob?: Blob;
  thumbnailUrl?: string;
  timestamp: string; // ISO String
  filterId?: string;
  filterName?: string;
  parametersApplied?: FilterParameters;
  width?: number;
  height?: number;
  duration?: number; // for videos, in seconds
  isFavorite?: boolean;
}

export type ActiveMode = 'PHOTO' | 'VIDEO' | 'PORTRAIT' | 'NIGHT' | 'CINEMATIC';

export type FlashMode = 'OFF' | 'ON' | 'AUTO';

export interface CameraSettings {
  resolution: '1080p' | '4k' | '720p';
  photoQuality: 'High' | 'Normal' | 'Raw';
  videoQuality: '60fps' | '30fps';
  enableHdr: boolean;
  enableGrid: boolean;
  autoApplyLastFilter: boolean;
  defaultFilterId: string;
}
