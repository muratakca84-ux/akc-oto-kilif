import { getDownloadURL, ref, uploadBytes } from "firebase/storage";
import { storage } from "@/lib/firebase";
import { compressImage } from "@/lib/compress-image";

export const MAX_LEAD_PHOTOS = 3;
const MAX_SOURCE_BYTES = 15 * 1024 * 1024;
const UPLOAD_TIMEOUT_MS = 25000;

function withTimeout(promise, ms) {
  return Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error("upload-timeout")), ms)),
  ]);
}

/** Yalnız görsel dosyaları, makul boyutta ve en fazla MAX_LEAD_PHOTOS adet kabul eder. */
export function pickLeadPhotos(fileList, existing = []) {
  const files = Array.from(fileList || []).filter(
    (file) => /^image\/(jpeg|png|webp|heic|heif)$/i.test(file.type) && file.size <= MAX_SOURCE_BYTES
  );
  return [...existing, ...files].slice(0, MAX_LEAD_PHOTOS);
}

/**
 * Fotoğrafları küçültüp Storage'a (public/leads/AAAA-AA/…) yükler.
 * Dönüş: { urls, failed }. Kurallar izin vermezse veya ağ koparsa hata fırlatmaz;
 * form fotoğrafsız gönderilmeye devam eder.
 */
export async function uploadLeadPhotos(files) {
  const urls = [];
  let failed = 0;
  const month = new Date().toISOString().slice(0, 7);

  for (const file of files) {
    try {
      const compressed = await compressImage(file, { maxSize: 1600, quality: 0.82 });
      const extension = compressed.type === "image/png" ? "png" : compressed.type === "image/webp" ? "webp" : "jpg";
      const name = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${extension}`;
      const fileRef = ref(storage, `public/leads/${month}/${name}`);
      await withTimeout(uploadBytes(fileRef, compressed, { contentType: compressed.type || "image/jpeg" }), UPLOAD_TIMEOUT_MS);
      urls.push(await withTimeout(getDownloadURL(fileRef), 10000));
    } catch {
      failed += 1;
    }
  }

  return { urls, failed };
}
