/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { CameraFilter, FilterParameters } from '../types';

/**
 * Parses XML filter templates and extracts filters
 * Handles GCam XMLs, Lightroom XMPs, and custom Filter Studio XML structures
 */
export function parseXmlFilter(xmlString: string, fileName: string): CameraFilter {
  // Create default parameters
  const params: FilterParameters = {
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

  try {
    const parser = new DOMParser();
    const xmlDoc = parser.parseFromString(xmlString, 'text/xml');

    // Check for parsing errors
    const parserError = xmlDoc.getElementsByTagName('parsererror');
    if (parserError.length > 0) {
      throw new Error(`Invalid XML structure: ${parserError[0].textContent || 'Syntax error'}`);
    }

    // Attempt to extract name
    let filterName = fileName.replace(/\.[^/.]+$/, ""); // Strip extension as default
    
    // Look for name tag in XML
    const nameTags = ['name', 'FilterName', 'Title', 'title', 'DisplayName', 'PresetName'];
    for (const tag of nameTags) {
      const el = xmlDoc.getElementsByTagName(tag);
      if (el.length > 0 && el[0].textContent) {
        filterName = el[0].textContent.trim();
        break;
      }
    }

    // Check if it's a Lightroom XMP XML format
    const rdfDescription = xmlDoc.getElementsByTagName('rdf:Description')[0] || 
                            xmlDoc.getElementsByTagName('Description')[0];
    
    if (rdfDescription) {
      // Lightroom uses attributes or elements with namespace "crs"
      const getAttr = (name: string): string | null => {
        return rdfDescription.getAttribute(`crs:${name}`) || 
               rdfDescription.getAttribute(name);
      };

      // Saturation
      const sat = getAttr('Saturation') || getAttr('Saturation2012');
      if (sat) {
        const val = parseFloat(sat);
        // Conversion: Lightroom saturation from -100 to 100 -> CSS scale 0.0 to 2.0
        params.saturation = 1.0 + (val / 100);
      }

      // Contrast
      const con = getAttr('Contrast') || getAttr('Contrast2012');
      if (con) {
        const val = parseFloat(con);
        // Conversion: Lightroom contrast -100 to 100 -> CSS scale 0.5 to 1.5
        params.contrast = 1.0 + (val / 200);
      }

      // Exposure
      const exp = getAttr('Exposure') || getAttr('Exposure2012');
      if (exp) {
        const val = parseFloat(exp);
        // Lightroom exposure is in EV stops (-4.0 to +4.0), let's map it smoothly
        params.exposure = val; // Store EV units, map to brightness in CSS later
      }

      // Highlights
      const high = getAttr('Highlights') || getAttr('Highlights2012');
      if (high) {
        params.highlights = parseFloat(high);
      }

      // Shadows
      const shad = getAttr('Shadows') || getAttr('Shadows2012');
      if (shad) {
        params.shadows = parseFloat(shad);
      }

      // Sharpness
      const sharp = getAttr('Sharpness');
      if (sharp) {
        const val = parseFloat(sharp); // 0 to 100
        params.sharpness = 1.0 + (val / 100);
      }

      // Vibrance
      const vib = getAttr('Vibrance');
      if (vib) {
        params.vibrance = 1.0 + (parseFloat(vib) / 100);
      }

      // Clarity
      const clar = getAttr('Clarity') || getAttr('Clarity2012');
      if (clar) {
        params.clarity = 1.0 + (parseFloat(clar) / 100);
      }

      // Temp & Tint
      const temp = getAttr('Temperature') || getAttr('ColorTemperature');
      if (temp) {
        // Map kelvins 2000-50000 into warmth slider range -50 to 50
        const kVal = parseFloat(temp);
        if (kVal > 1000) {
          params.warmth = Math.round((kVal - 5500) / 100); // 5500K is neutral
        } else {
          params.warmth = kVal; // Already standard range
        }
      }
      
      const tintVal = getAttr('Tint');
      if (tintVal) {
        params.tint = parseFloat(tintVal);
      }
    }

    // General or custom mobile camera filters
    const readTagValue = (tags: string[]): number | null => {
      for (const tag of tags) {
        const elements = xmlDoc.getElementsByTagName(tag);
        if (elements.length > 0 && elements[0].textContent) {
          const val = parseFloat(elements[0].textContent);
          if (!isNaN(val)) return val;
        }
      }
      return null;
    };

    // Parse values from xml tags
    const saturation = readTagValue(['saturation', 'saturate', 'sat', 'ColorSaturation', 'Saturation']);
    if (saturation !== null) {
      params.saturation = saturation > 5 ? saturation / 100 : saturation; // Handle percentage
    }

    const contrast = readTagValue(['contrast', 'con', 'Contrast', 'ColorContrast']);
    if (contrast !== null) {
      params.contrast = contrast > 5 ? contrast / 100 : contrast;
    }

    const exposure = readTagValue(['exposure', 'exp', 'Exposure', 'ExpValue']);
    if (exposure !== null) {
      params.exposure = exposure > 5 ? (exposure - 100) / 100 : exposure; // EV scale
    }

    const brightness = readTagValue(['brightness', 'bright', 'Brightness']);
    if (brightness !== null) {
      params.brightness = brightness > 5 ? brightness / 100 : brightness;
    }

    const warmth = readTagValue(['warmth', 'warm', 'temperature', 'temp', 'Temperature', 'ColorTemp']);
    if (warmth !== null) {
      params.warmth = warmth;
    }

    const tint = readTagValue(['tint', 'Tint', 'ColorTint']);
    if (tint !== null) {
      params.tint = tint;
    }

    const highlights = readTagValue(['highlights', 'highlight', 'high', 'Highlights', 'HighlightValue']);
    if (highlights !== null) {
      params.highlights = highlights;
    }

    const shadows = readTagValue(['shadows', 'shadow', 'shad', 'Shadows', 'ShadowValue']);
    if (shadows !== null) {
      params.shadows = shadows;
    }

    const sharpness = readTagValue(['sharpness', 'sharp', 'Sharpness', 'Sharpening']);
    if (sharpness !== null) {
      params.sharpness = sharpness > 5 ? sharpness / 100 : sharpness;
    }

    const vibrance = readTagValue(['vibrance', 'vib', 'Vibrance']);
    if (vibrance !== null) {
      params.vibrance = vibrance > 5 ? vibrance / 100 : vibrance;
    }

    const clarity = readTagValue(['clarity', 'clar', 'Clarity']);
    if (clarity !== null) {
      params.clarity = clarity > 5 ? clarity / 100 : clarity;
    }

    // Clamp values to safe boundaries
    params.saturation = Math.max(0, Math.min(3.0, params.saturation));
    params.contrast = Math.max(0.1, Math.min(3.0, params.contrast));
    params.brightness = Math.max(0.1, Math.min(3.0, params.brightness));
    params.sharpness = Math.max(0, Math.min(3.0, params.sharpness));
    params.vibrance = Math.max(0, Math.min(3.0, params.vibrance));
    params.clarity = Math.max(0.1, Math.min(3.0, params.clarity));
    params.warmth = Math.max(-100, Math.min(100, params.warmth));
    params.tint = Math.max(-100, Math.min(100, params.tint));
    params.exposure = Math.max(-5.0, Math.min(5.0, params.exposure));
    params.highlights = Math.max(-100, Math.min(100, params.highlights));
    params.shadows = Math.max(-100, Math.min(100, params.shadows));

    // Return the built filter
    return {
      id: `filter_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
      name: filterName,
      category: 'Custom XML',
      dateAdded: new Date().toISOString(),
      isFavorite: false,
      isCustomXml: true,
      rawXml: xmlString,
      parameters: params
    };

  } catch (error) {
    console.error('XML parsing error:', error);
    throw new Error(`Failed to parse XML: ${error instanceof Error ? error.message : 'Unknown XML error'}`);
  }
}

/**
 * Packs active filters, categories, and favorites into a JSON string backup
 */
export function createBackupString(filters: CameraFilter[]): string {
  const payload = {
    version: '1.0',
    timestamp: new Date().toISOString(),
    filters: filters.filter(f => f.isCustomXml)
  };
  return JSON.stringify(payload, null, 2);
}

/**
 * Restores custom XML filters from a backup JSON string
 */
export function restoreBackup(backupJson: string): CameraFilter[] {
  try {
    const data = JSON.parse(backupJson);
    if (!data.filters || !Array.isArray(data.filters)) {
      throw new Error('Invalid backup file structure: missing filters array.');
    }
    return data.filters as CameraFilter[];
  } catch (e) {
    throw new Error(`Restore failed: ${e instanceof Error ? e.message : 'Invalid JSON format'}`);
  }
}

/**
 * Generates the CSS filter rule string based on the FilterParameters
 */
export function getCssFilterString(p: FilterParameters, addSvgFilter: boolean = false): string {
  // Map exposure (-5 to 5) to brightness modifier (1.0 neutral, EV units roughly add ~15-20% brightness per stop)
  const exposureBrightnessMultiplier = p.exposure >= 0 
    ? 1.0 + (p.exposure * 0.25)
    : 1.0 / (1.0 + (Math.abs(p.exposure) * 0.25));
  
  const finalBrightness = p.brightness * exposureBrightnessMultiplier;
  
  // Combine native CSS filters
  let filters = `brightness(${finalBrightness.toFixed(2)}) contrast(${p.contrast.toFixed(2)}) saturate(${p.saturation.toFixed(2)})`;
  
  // Approximate Warmth / Tint using hue-rotate and sepia
  if (p.warmth !== 0) {
    if (p.warmth > 0) {
      // Warmth (yellow/red): add sepia and subtle negative hue-rotate
      const sepiaAmount = Math.min(1, p.warmth / 80).toFixed(2);
      filters += ` sepia(${sepiaAmount})`;
    } else {
      // Cold (blue): negative sepia or hue shift towards blue
      const blueShift = Math.max(-30, p.warmth / 3).toFixed(1);
      filters += ` hue-rotate(${blueShift}deg) saturate(${(1.0 + Math.abs(p.warmth) / 250).toFixed(2)})`;
    }
  }

  if (p.tint !== 0) {
    // Tint (green to magenta): hue rotate rotates color wheel
    const hueRotation = (p.tint / 4).toFixed(1);
    filters += ` hue-rotate(${hueRotation}deg)`;
  }

  // Highlights and Shadows mapping (approximated with contrast tweaks if extreme)
  if (p.highlights !== 0 || p.shadows !== 0) {
    // Higher shadows -> map to slightly brighter and lower contrast
    // Lower highlights -> map to slightly darker highlights
    const shadowBoost = (p.shadows / 400).toFixed(3);
    const highlightReduction = (p.highlights / 400).toFixed(3);
    // Add extra custom contrast adjustments
    const detailTweak = 1.0 + parseFloat(shadowBoost) + parseFloat(highlightReduction);
    if (Math.abs(detailTweak - 1.0) > 0.01) {
      filters += ` contrast(${Math.max(0.6, Math.min(1.5, detailTweak)).toFixed(2)})`;
    }
  }

  // Vibrance & Clarity (approximated)
  if (p.vibrance !== 1.0) {
    filters += ` saturate(${p.vibrance.toFixed(2)})`;
  }
  if (p.clarity !== 1.0) {
    // Clarity maps to high-radius contrast enhancement
    filters += ` contrast(${p.clarity.toFixed(2)})`;
  }

  // If a custom filter SVG filter is connected, we can link it
  if (addSvgFilter) {
    filters += ` url(#custom-camera-matrix)`;
  }

  return filters;
}
