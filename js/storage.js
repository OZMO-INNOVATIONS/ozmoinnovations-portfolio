// ==========================================================================
// OZMO INNOVATIONS — SUPABASE IMAGE STORAGE ('ozmo-projects')
// Supports client-side WebP optimization, preview, replace, delete, signed URLs
// ==========================================================================

import { STORAGE_BUCKET } from './config.js';
import { getSupabaseClient, requireSupabaseClient } from './supabase-client.js';

const ALLOWED_MIME_TYPES = new Set([
  'image/webp',
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/svg+xml',
]);
const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

// Session in-memory cache for signed URLs { path -> { url, expiresAt } }
const signedUrlCache = new Map();

export function validateImageFile(file) {
  if (!file) throw new Error('No image file selected.');
  if (!ALLOWED_MIME_TYPES.has(file.type)) {
    throw new Error(`Unsupported file format (${file.type || 'unknown'}). Use PNG, JPG, WebP, or SVG.`);
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    throw new Error(`Image "${file.name}" exceeds the 10 MB limit.`);
  }
}

/**
 * Optimizes PNG/JPEG images to WebP in-browser before uploading to Supabase Storage.
 * Preserves SVG files untouched.
 */
export async function optimizeImageToWebP(file, { maxWidth = 1600, maxHeight = 1600, quality = 0.86 } = {}) {
  validateImageFile(file);

  if (file.type === 'image/svg+xml') {
    return { blob: file, ext: 'svg', contentType: 'image/svg+xml' };
  }

  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      try {
        let { width, height } = img;
        if (width > maxWidth || height > maxHeight) {
          const ratio = Math.min(maxWidth / width, maxHeight / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);

        canvas.toBlob(
          (blob) => {
            URL.revokeObjectURL(objectUrl);
            if (!blob) {
              resolve({ blob: file, ext: file.name.split('.').pop() || 'webp', contentType: file.type });
              return;
            }
            resolve({ blob, ext: 'webp', contentType: 'image/webp' });
          },
          'image/webp',
          quality
        );
      } catch (err) {
        URL.revokeObjectURL(objectUrl);
        reject(err);
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error(`Could not decode image "${file.name}".`));
    };

    img.src = objectUrl;
  });
}

/**
 * Uploads an image into ozmo-projects/<folder>/<filename>.
 */
export async function uploadStorageAsset({ folder, file, baseName, maxWidth = 1600 }) {
  const supabase = requireSupabaseClient();
  const { blob, ext, contentType } = await optimizeImageToWebP(file, { maxWidth });
  const cleanFolder = String(folder).replace(/^\/+|\/+$/g, '');
  const cleanName = String(baseName || `asset-${Date.now()}`).replace(/[^a-zA-Z0-9-_]/g, '-');
  const storagePath = `${cleanFolder}/${cleanName}.${ext}`;

  const { error } = await supabase.storage
    .from(STORAGE_BUCKET)
    .upload(storagePath, blob, {
      contentType,
      upsert: true,
      cacheControl: '3600',
    });

  if (error) {
    throw new Error(`Upload failed: ${error.message}`);
  }

  signedUrlCache.delete(storagePath);
  const signedUrl = await resolveImageUrl(storagePath);
  return { path: storagePath, signedUrl };
}

export async function deleteStoragePaths(paths = []) {
  const clean = paths.filter((p) => p && !/^https?:\/\//i.test(p));
  if (!clean.length) return;
  const supabase = requireSupabaseClient();
  const { error } = await supabase.storage.from(STORAGE_BUCKET).remove(clean);
  if (error) throw new Error(`Storage delete failed: ${error.message}`);
  clean.forEach((p) => signedUrlCache.delete(p));
}

export async function resolveImageUrl(path) {
  if (!path) return null;
  if (/^https?:\/\//i.test(path) || path.startsWith('data:') || path.startsWith('blob:') || path.startsWith('assets/')) {
    return path;
  }

  const cached = signedUrlCache.get(path);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.url;
  }

  const supabase = getSupabaseClient();
  if (!supabase) return null;

  const { data, error } = await supabase.storage
    .from(STORAGE_BUCKET)
    .createSignedUrl(path, 3600);

  if (error || !data?.signedUrl) return null;

  signedUrlCache.set(path, {
    url: data.signedUrl,
    expiresAt: Date.now() + 45 * 60 * 1000,
  });
  return data.signedUrl;
}

export async function resolveImageUrls(paths = []) {
  const uniquePaths = [...new Set(paths.filter(Boolean))];
  const result = {};
  const toFetch = [];

  for (const path of uniquePaths) {
    if (/^https?:\/\//i.test(path) || path.startsWith('data:') || path.startsWith('blob:') || path.startsWith('assets/')) {
      result[path] = path;
      continue;
    }
    const cached = signedUrlCache.get(path);
    if (cached && cached.expiresAt > Date.now()) {
      result[path] = cached.url;
    } else {
      toFetch.push(path);
    }
  }

  if (toFetch.length === 0) return result;

  const supabase = getSupabaseClient();
  if (!supabase) return result;

  const { data, error } = await supabase.storage
    .from(STORAGE_BUCKET)
    .createSignedUrls(toFetch, 3600);

  if (!error && Array.isArray(data)) {
    const expiresAt = Date.now() + 45 * 60 * 1000;
    data.forEach((item) => {
      if (item?.path && item?.signedUrl) {
        signedUrlCache.set(item.path, { url: item.signedUrl, expiresAt });
        result[item.path] = item.signedUrl;
      }
    });
  }

  return result;
}
