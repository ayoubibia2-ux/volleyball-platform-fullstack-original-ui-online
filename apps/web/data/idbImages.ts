// Lightweight IndexedDB helper for storing images as Blobs.
// Prevents localStorage quota issues when many leagues/teams have logos.

export type StoredImageRecord = {
  id: string;
  blob: Blob;
  createdAt: number;
};

const DB_NAME = 'vnl_db';
const DB_VERSION = 1;
const STORE_NAME = 'images';

function newId(prefix = 'img'): string {
  const anyCrypto = (globalThis as any).crypto;
  if (anyCrypto?.randomUUID) {
    return `${prefix}-${anyCrypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);

    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };

    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function putImageBlob(blob: Blob, id?: string): Promise<string> {
  const db = await openDb();
  const imageId = id || newId('img');

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    store.put({ id: imageId, blob, createdAt: Date.now() } as StoredImageRecord);

    tx.oncomplete = () => {
      db.close();
      resolve(imageId);
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}

export async function getImageBlob(id: string): Promise<Blob | null> {
  if (!id) return null;
  const db = await openDb();

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const req = store.get(id);

    req.onsuccess = () => {
      const rec = req.result as StoredImageRecord | undefined;
      resolve(rec?.blob || null);
    };
    req.onerror = () => reject(req.error);

    tx.oncomplete = () => db.close();
  });
}

export async function deleteImage(id: string): Promise<void> {
  if (!id) return;
  const db = await openDb();

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    store.delete(id);

    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}

export async function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

export async function dataUrlToBlob(dataUrl: string): Promise<Blob> {
  // Works for base64 data URLs
  const res = await fetch(dataUrl);
  return await res.blob();
}
