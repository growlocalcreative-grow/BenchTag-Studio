import { deleteObject, getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { storage } from '../lib/firebase';

/**
 * Image Storage Service Layer (v1: Firebase Storage + IndexedDB thumbnail cache -> Future: Cloudflare R2 / Custom CDN)
 *
 * All piece photo uploads, URL resolution, and deletions flow through this module so
 * migrating to Cloudflare R2 once your final brand domain is live only requires updating
 * `STORAGE_DRIVER` and swapping the upload/resolve adapter below:
 *
 * Future Cloudflare R2 Migration Notes:
 * 1. Add a server endpoint `/api/storage/presign-r2` that verifies the Firebase ID token
 *    and returns a short-lived S3-compatible PUT URL for `users/{userId}/items/{itemId}/{filename}`.
 * 2. Upload the compressed Blob directly to R2 via fetch(presignedUrl, { method: 'PUT', body: blob }).
 * 3. Resolve public/signed CDN URLs using `R2_PUBLIC_CDN_BASE_URL` (e.g., `https://images.benchtag.app/...`).
 * 4. Keep `photoStoragePath` stored identically (`users/{userId}/items/{itemId}/{filename}`) for zero DB migrations.
 */

export type StorageDriver = 'firebase' | 'cloudflare-r2';
export const STORAGE_DRIVER: StorageDriver = 'firebase' as StorageDriver;

// Future CDN base URL placeholder when switching STORAGE_DRIVER to 'cloudflare-r2'
const FUTURE_R2_CDN_BASE_URL: string = '';

export const LOCAL_THUMB_PREFIX = 'local-thumb:';
const THUMB_DB_NAME = 'benchtag-thumbnails';
const THUMB_STORE_NAME = 'thumbnails';
const CLOUD_UPLOAD_TIMEOUT_MS = 4500;

const objectUrlCache = new Map<string, string>();
let dbPromise: Promise<IDBDatabase | null> | null = null;

export interface UploadedImageResult {
  photoUrl: string;
  photoStoragePath: string;
  usedLocalFallback: boolean;
}

export function isLocalThumbnailPath(path?: string | null): boolean {
  return Boolean(path && path.startsWith(LOCAL_THUMB_PREFIX));
}

export function getLocalThumbnailKey(userId: string, itemId: string): string {
  return `${LOCAL_THUMB_PREFIX}${userId}:${itemId}:${Date.now().toString(36)}`;
}

function openThumbnailDb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return Promise.resolve(null);
  }
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve) => {
    try {
      const request = window.indexedDB.open(THUMB_DB_NAME, 1);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(THUMB_STORE_NAME)) {
          db.createObjectStore(THUMB_STORE_NAME);
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });

  return dbPromise;
}

export async function saveLocalThumbnail(key: string, blob: Blob): Promise<string> {
  const previous = objectUrlCache.get(key);
  if (previous) {
    URL.revokeObjectURL(previous);
  }
  const objectUrl = URL.createObjectURL(blob);
  objectUrlCache.set(key, objectUrl);

  const db = await openThumbnailDb();
  if (!db) return objectUrl;

  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(THUMB_STORE_NAME, 'readwrite');
      tx.objectStore(THUMB_STORE_NAME).put(blob, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });

  return objectUrl;
}

export async function getLocalThumbnailUrl(key: string): Promise<string> {
  if (!key) return '';
  const cached = objectUrlCache.get(key);
  if (cached) return cached;

  const db = await openThumbnailDb();
  if (!db) return '';

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(THUMB_STORE_NAME, 'readonly');
      const req = tx.objectStore(THUMB_STORE_NAME).get(key);
      req.onsuccess = () => {
        const blob = req.result;
        if (blob instanceof Blob) {
          const url = URL.createObjectURL(blob);
          objectUrlCache.set(key, url);
          resolve(url);
        } else {
          resolve('');
        }
      };
      req.onerror = () => resolve('');
    } catch {
      resolve('');
    }
  });
}

export async function copyLocalThumbnail(sourceKey: string, targetKey: string): Promise<boolean> {
  const db = await openThumbnailDb();
  if (!db) return false;

  return new Promise((resolve) => {
    try {
      const readTx = db.transaction(THUMB_STORE_NAME, 'readonly');
      const req = readTx.objectStore(THUMB_STORE_NAME).get(sourceKey);
      req.onsuccess = () => {
        const blob = req.result;
        if (!(blob instanceof Blob)) {
          resolve(false);
          return;
        }
        void saveLocalThumbnail(targetKey, blob).then(() => resolve(true));
      };
      req.onerror = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

export async function deleteLocalThumbnail(key: string): Promise<void> {
  if (!key) return;
  const cached = objectUrlCache.get(key);
  if (cached) {
    URL.revokeObjectURL(cached);
    objectUrlCache.delete(key);
  }

  const db = await openThumbnailDb();
  if (!db) return;

  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(THUMB_STORE_NAME, 'readwrite');
      tx.objectStore(THUMB_STORE_NAME).delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

/**
 * Compresses and downscales workshop phone photos client-side before upload or AI estimation
 * so mobile craft-fair uploads stay fast and crisp (max 1200px wide, JPEG quality 0.82).
 */
export async function compressWorkshopImage(
  file: File,
  maxDimension = 1200,
  quality = 0.82
): Promise<{ blob: Blob; dataUrl: string; mimeType: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read selected image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Selected file is not a valid image.'));
      img.onload = () => {
        const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context unavailable for image compression.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const mimeType = 'image/jpeg';
        const dataUrl = canvas.toDataURL(mimeType, quality);
        canvas.toBlob(
          (blob) => {
            if (!blob) {
              reject(new Error('Image compression failed.'));
              return;
            }
            resolve({ blob, dataUrl, mimeType });
          },
          mimeType,
          quality
        );
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

function sanitizeFilename(name: string): string {
  const clean = name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 60);
  return clean.length > 0 ? clean : 'piece.jpg';
}

/**
 * Uploads a woodworking piece photo to Firebase Storage under:
 * `users/{userId}/items/{itemId}/{timestamp}_{filename}`
 */
export async function uploadItemPhoto(
  userId: string,
  itemId: string,
  file: File
): Promise<UploadedImageResult> {
  const { blob } = await compressWorkshopImage(file, 1280, 0.84);
  const safeName = `${Date.now()}_${sanitizeFilename(file.name.replace(/\.[^.]+$/, '.jpg'))}`;
  const storagePath = `users/${userId}/items/${itemId}/${safeName}`;

  if (STORAGE_DRIVER === 'firebase') {
    const storageRef = ref(storage, storagePath);
    await uploadBytes(storageRef, blob, {
      contentType: 'image/jpeg',
      cacheControl: 'public, max-age=31536000',
    });
    const downloadUrl = await getDownloadURL(storageRef);
    return {
      photoUrl: downloadUrl,
      photoStoragePath: storagePath,
      usedLocalFallback: false,
    };
  }

  // Cloudflare R2 seam (future)
  throw new Error('Cloudflare R2 driver is not yet enabled. Switch STORAGE_DRIVER to firebase.');
}

/**
 * Always saves a crisp 480px local thumbnail in IndexedDB immediately, then attempts
 * a bounded-timeout upload to Firebase Storage. If cloud Storage is unavailable or offline,
 * returns a lightweight `local-thumb:` pointer for Firestore (never storing raw image data in Firestore).
 */
export async function savePiecePhotoWithFallback(
  userId: string,
  itemId: string,
  file: File,
  previousStoragePath?: string
): Promise<UploadedImageResult> {
  const localKey = getLocalThumbnailKey(userId, itemId);
  const { blob: thumbBlob } = await compressWorkshopImage(file, 480, 0.82);
  await saveLocalThumbnail(localKey, thumbBlob);

  if (previousStoragePath && isLocalThumbnailPath(previousStoragePath) && previousStoragePath !== localKey) {
    void deleteLocalThumbnail(previousStoragePath);
  }

  try {
    const cloudUpload = uploadItemPhoto(userId, itemId, file);
    const timeout = new Promise<never>((_, reject) => {
      window.setTimeout(() => reject(new Error('Cloud photo upload timed out.')), CLOUD_UPLOAD_TIMEOUT_MS);
    });
    return await Promise.race([cloudUpload, timeout]);
  } catch {
    return {
      photoUrl: '',
      photoStoragePath: localKey,
      usedLocalFallback: true,
    };
  }
}

/**
 * Resolves a stored image URL, allowing transparent CDN rewriting once migrated to Cloudflare R2.
 */
export function resolveItemImageUrl(photoUrl: string, photoStoragePath?: string): string {
  if (STORAGE_DRIVER === 'cloudflare-r2' && FUTURE_R2_CDN_BASE_URL && photoStoragePath) {
    return `${FUTURE_R2_CDN_BASE_URL.replace(/\/$/, '')}/${photoStoragePath.replace(/^\//, '')}`;
  }
  return photoUrl || '';
}

/**
 * Deletes an item's stored photo from IndexedDB and/or Firebase Storage.
 */
export async function deleteItemPhoto(photoStoragePath: string): Promise<void> {
  if (!photoStoragePath) return;
  if (isLocalThumbnailPath(photoStoragePath)) {
    await deleteLocalThumbnail(photoStoragePath);
    return;
  }
  if (!photoStoragePath.startsWith('users/')) return;
  if (STORAGE_DRIVER === 'firebase') {
    try {
      const storageRef = ref(storage, photoStoragePath);
      await deleteObject(storageRef);
    } catch {
      // Ignore already-deleted or inaccessible storage objects
    }
  }
}

/**
 * Converts a local URL (such as a bundled sample photo or blob URL) into base64 for the Gemini photo estimator.
 */
export async function imageUrlToBase64(url: string): Promise<{ base64: string; mimeType: string }> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error('Could not load sample image.');
  }
  const blob = await response.blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not encode sample image.'));
    reader.onload = () => {
      const result = String(reader.result);
      const [header, base64] = result.split(',');
      const mimeMatch = header.match(/data:(.*);base64/);
      resolve({
        base64: base64 ?? '',
        mimeType: mimeMatch?.[1] ?? 'image/jpeg',
      });
    };
    reader.readAsDataURL(blob);
  });
}
