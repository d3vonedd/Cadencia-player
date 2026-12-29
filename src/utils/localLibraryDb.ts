import { Song } from '@/src/types/music';

const DB_NAME = 'cadencia_local_library';
const DB_VERSION = 1;
const STORE_NAME = 'tracks';

export interface StoredLocalTrack {
  id: string;
  song: Song;
  audioBlob: Blob;
  coverBlob?: Blob | null;
  addedAt: number;
}

export interface HydratedLocalTrack {
  song: Song;
  audioUrl: string;
  coverUrl: string;
}

function isIndexedDBAvailable(): boolean {
  try {
    return typeof window !== 'undefined' && 'indexedDB' in window && window.indexedDB !== null;
  } catch {
    return false;
  }
}

function openLibraryDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!isIndexedDBAvailable()) {
      reject(new Error('IndexedDB unavailable'));
      return;
    }

    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        store.createIndex('addedAt', 'addedAt', { unique: false });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('IndexedDB open error'));
  });
}

function stripEphemeralUrls(song: Song): Song {
  const sanitizedCover = song.coverUrl.startsWith('blob:') ? '' : song.coverUrl;
  return {
    ...song,
    coverUrl: sanitizedCover,
    localAudioUrl: undefined,
    isLocal: true,
  };
}

export async function saveLocalTrack(
  song: Song,
  audioBlob: Blob,
  coverBlob?: Blob | null
): Promise<boolean> {
  try {
    const db = await openLibraryDb();
    const record: StoredLocalTrack = {
      id: song.id,
      song: stripEphemeralUrls(song),
      audioBlob,
      coverBlob: coverBlob ?? null,
      addedAt: song.addedAt,
    };

    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(record);
      req.onerror = () => reject(req.error ?? new Error('IndexedDB write error'));
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('IndexedDB transaction error'));
      tx.onabort = () => reject(tx.error ?? new Error('IndexedDB transaction aborted'));
    });

    db.close();
    return true;
  } catch {
    return false;
  }
}

export async function loadAllLocalTracks(): Promise<HydratedLocalTrack[]> {
  try {
    const db = await openLibraryDb();
    const records = await new Promise<StoredLocalTrack[]>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : []);
      req.onerror = () => reject(req.error ?? new Error('IndexedDB read error'));
    });
    db.close();

    return records
      .filter((r) => r && r.id && r.song && r.audioBlob instanceof Blob)
      .sort((a, b) => (b.addedAt ?? 0) - (a.addedAt ?? 0))
      .map((record) => {
        const audioUrl = URL.createObjectURL(record.audioBlob);
        const coverUrl =
          record.coverBlob instanceof Blob
            ? URL.createObjectURL(record.coverBlob)
            : record.song.coverUrl && !record.song.coverUrl.startsWith('blob:')
              ? record.song.coverUrl
              : '';
        return {
          song: {
            ...record.song,
            id: record.id,
            coverUrl,
            localAudioUrl: audioUrl,
            isLocal: true,
          },
          audioUrl,
          coverUrl,
        };
      });
  } catch {
    return [];
  }
}

export async function deleteLocalTrack(id: string): Promise<boolean> {
  try {
    const db = await openLibraryDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.delete(id);
      req.onerror = () => reject(req.error ?? new Error('IndexedDB delete error'));
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('IndexedDB delete transaction error'));
    });
    db.close();
    return true;
  } catch {
    return false;
  }
}
