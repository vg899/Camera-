/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { CameraFilter, GalleryItem } from './types';

const DB_NAME = 'iPhoneCameraStudioDB';
const DB_VERSION = 1;

// Memory storage fallback for environments where IndexedDB is blocked or unsupported (like private tabs or iframe sandboxes)
const memoryStores = {
  filters: new Map<string, any>(),
  gallery: new Map<string, any>(),
  settings: new Map<string, any>()
};

let useMemoryDB = false;

// Pre-detect availability
try {
  if (typeof indexedDB === 'undefined' || !indexedDB) {
    useMemoryDB = true;
    console.warn('IndexedDB not supported in this environment, falling back to in-memory database.');
  }
} catch (e) {
  useMemoryDB = true;
  console.warn('IndexedDB check threw an error, falling back to in-memory database:', e);
}

export function initDB(): Promise<IDBDatabase | null> {
  if (useMemoryDB) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = () => {
        const db = request.result;
        
        // Store custom and uploaded filters
        if (!db.objectStoreNames.contains('filters')) {
          db.createObjectStore('filters', { keyPath: 'id' });
        }

        // Store captured photos and recorded videos
        if (!db.objectStoreNames.contains('gallery')) {
          db.createObjectStore('gallery', { keyPath: 'id' });
        }

        // Store settings and collections
        if (!db.objectStoreNames.contains('settings')) {
          db.createObjectStore('settings', { keyPath: 'id' });
        }
      };

      request.onsuccess = () => {
        resolve(request.result);
      };

      request.onerror = () => {
        console.warn('Failed to open IndexedDB, falling back to in-memory store.');
        useMemoryDB = true;
        resolve(null);
      };
    } catch (err) {
      console.warn('IndexedDB open threw an error, falling back to in-memory store:', err);
      useMemoryDB = true;
      resolve(null);
    }
  });
}

// Filters Store API
export async function saveFilter(filter: CameraFilter): Promise<void> {
  const db = await initDB();
  if (useMemoryDB || !db) {
    memoryStores.filters.set(filter.id, JSON.parse(JSON.stringify(filter)));
    return;
  }
  return new Promise((resolve, reject) => {
    try {
      const transaction = db.transaction('filters', 'readwrite');
      const store = transaction.objectStore('filters');
      const request = store.put(filter);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    } catch (e) {
      console.warn('IndexedDB saveFilter failed, using memory store fallback:', e);
      useMemoryDB = true;
      memoryStores.filters.set(filter.id, JSON.parse(JSON.stringify(filter)));
      resolve();
    }
  });
}

export async function getFilters(): Promise<CameraFilter[]> {
  const db = await initDB();
  if (useMemoryDB || !db) {
    return Array.from(memoryStores.filters.values());
  }
  return new Promise((resolve, reject) => {
    try {
      const transaction = db.transaction('filters', 'readonly');
      const store = transaction.objectStore('filters');
      const request = store.getAll();
      request.onsuccess = () => resolve(request.result || []);
      request.onerror = () => reject(request.error);
    } catch (e) {
      console.warn('IndexedDB getFilters failed, falling back to memory store:', e);
      useMemoryDB = true;
      resolve(Array.from(memoryStores.filters.values()));
    }
  });
}

export async function deleteFilter(id: string): Promise<void> {
  const db = await initDB();
  if (useMemoryDB || !db) {
    memoryStores.filters.delete(id);
    return;
  }
  return new Promise((resolve, reject) => {
    try {
      const transaction = db.transaction('filters', 'readwrite');
      const store = transaction.objectStore('filters');
      const request = store.delete(id);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    } catch (e) {
      console.warn('IndexedDB deleteFilter failed, using memory fallback:', e);
      useMemoryDB = true;
      memoryStores.filters.delete(id);
      resolve();
    }
  });
}

// Gallery Store API
export async function saveGalleryItem(item: GalleryItem): Promise<void> {
  const db = await initDB();
  if (useMemoryDB || !db) {
    memoryStores.gallery.set(item.id, JSON.parse(JSON.stringify(item)));
    return;
  }
  return new Promise((resolve, reject) => {
    try {
      const transaction = db.transaction('gallery', 'readwrite');
      const store = transaction.objectStore('gallery');
      const request = store.put(item);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    } catch (e) {
      console.warn('IndexedDB saveGalleryItem failed, using memory fallback:', e);
      useMemoryDB = true;
      memoryStores.gallery.set(item.id, JSON.parse(JSON.stringify(item)));
      resolve();
    }
  });
}

export async function getGalleryItems(): Promise<GalleryItem[]> {
  const db = await initDB();
  if (useMemoryDB || !db) {
    const items = Array.from(memoryStores.gallery.values());
    items.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    return items;
  }
  return new Promise((resolve, reject) => {
    try {
      const transaction = db.transaction('gallery', 'readonly');
      const store = transaction.objectStore('gallery');
      const request = store.getAll();
      
      request.onsuccess = () => {
        const items = request.result || [];
        items.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
        resolve(items);
      };
      request.onerror = () => reject(request.error);
    } catch (e) {
      console.warn('IndexedDB getGalleryItems failed, falling back to memory store:', e);
      useMemoryDB = true;
      const items = Array.from(memoryStores.gallery.values());
      items.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
      resolve(items);
    }
  });
}

export async function deleteGalleryItem(id: string): Promise<void> {
  const db = await initDB();
  if (useMemoryDB || !db) {
    memoryStores.gallery.delete(id);
    return;
  }
  return new Promise((resolve, reject) => {
    try {
      const transaction = db.transaction('gallery', 'readwrite');
      const store = transaction.objectStore('gallery');
      const request = store.delete(id);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    } catch (e) {
      console.warn('IndexedDB deleteGalleryItem failed, fallback to memory:', e);
      useMemoryDB = true;
      memoryStores.gallery.delete(id);
      resolve();
    }
  });
}

// Settings and General Metadata UI API
export async function saveAppSetting(key: string, value: any): Promise<void> {
  const db = await initDB();
  if (useMemoryDB || !db) {
    memoryStores.settings.set(key, JSON.parse(JSON.stringify({ value })));
    return;
  }
  return new Promise((resolve, reject) => {
    try {
      const transaction = db.transaction('settings', 'readwrite');
      const store = transaction.objectStore('settings');
      const request = store.put({ id: key, value });
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    } catch (e) {
      console.warn('IndexedDB saveAppSetting failed, falling back to memory:', e);
      useMemoryDB = true;
      memoryStores.settings.set(key, JSON.parse(JSON.stringify({ value })));
      resolve();
    }
  });
}

export async function getAppSetting<T>(key: string, defaultValue: T): Promise<T> {
  const db = await initDB();
  if (useMemoryDB || !db) {
    const record = memoryStores.settings.get(key);
    return record ? (record.value as T) : defaultValue;
  }
  return new Promise((resolve) => {
    try {
      const transaction = db.transaction('settings', 'readonly');
      const store = transaction.objectStore('settings');
      const request = store.get(key);
      request.onsuccess = () => {
        if (request.result) {
          resolve(request.result.value as T);
        } else {
          resolve(defaultValue);
        }
      };
      request.onerror = () => resolve(defaultValue);
    } catch (e) {
      console.warn('IndexedDB getAppSetting failed, falling back to memory:', e);
      useMemoryDB = true;
      const record = memoryStores.settings.get(key);
      resolve(record ? (record.value as T) : defaultValue);
    }
  });
}
