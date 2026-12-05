import { appConfig } from '../config/appConfig';
import type { FlashcardCollectionState } from '../types/flashcardTypes';

const databaseVersion = 1;
const storeName = 'collectionState';
const stateRecordKey = 'primary';

function getDatabaseName(): string {
  return `${appConfig.storageKeyPrefix}Db`;
}

function getLocalStorageKey(): string {
  return `${appConfig.storageKeyPrefix}CollectionBackup`;
}

function isIndexedDbAvailable(): boolean {
  return typeof indexedDB !== 'undefined';
}

function openCollectionDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(getDatabaseName(), databaseVersion);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(storeName)) {
        db.createObjectStore(storeName);
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Failed to open IndexedDB.'));
  });
}

function readFromLocalStorage(): FlashcardCollectionState | null {
  try {
    if (typeof localStorage === 'undefined') {
      return null;
    }
    const raw = localStorage.getItem(getLocalStorageKey());
    if (!raw) {
      return null;
    }
    return JSON.parse(raw) as FlashcardCollectionState;
  } catch {
    return null;
  }
}

function writeToLocalStorage(state: FlashcardCollectionState): void {
  try {
    if (typeof localStorage === 'undefined') {
      return;
    }
    localStorage.setItem(getLocalStorageKey(), JSON.stringify(state));
  } catch {
    // Ignore localStorage quota errors when IndexedDB succeeds
  }
}

export async function loadCollectionState(): Promise<FlashcardCollectionState | null> {
  if (isIndexedDbAvailable()) {
    try {
      const db = await openCollectionDatabase();
      const loaded = await new Promise<FlashcardCollectionState | null>((resolve, reject) => {
        const transaction = db.transaction(storeName, 'readonly');
        const store = transaction.objectStore(storeName);
        const request = store.get(stateRecordKey);

        request.onsuccess = () => {
          resolve((request.result as FlashcardCollectionState | undefined) ?? null);
        };
        request.onerror = () => {
          reject(request.error ?? new Error('Failed to read collection from IndexedDB.'));
        };
      });
      db.close();
      if (loaded) {
        return loaded;
      }
    } catch {
      // Fall back to localStorage if IndexedDB fails in restricted contexts
    }
  }

  return readFromLocalStorage();
}

export async function saveCollectionState(state: FlashcardCollectionState): Promise<void> {
  writeToLocalStorage(state);

  if (!isIndexedDbAvailable()) {
    return;
  }

  try {
    const db = await openCollectionDatabase();
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction(storeName, 'readwrite');
      const store = transaction.objectStore(storeName);
      const request = store.put(state, stateRecordKey);

      request.onsuccess = () => resolve();
      request.onerror = () =>
        reject(request.error ?? new Error('Failed to persist collection in IndexedDB.'));
    });
    db.close();
  } catch {
    // localStorage copy already persisted above
  }
}
