import { getDownloadURL, ref, uploadBytes } from "firebase/storage";
import { storage } from "@/lib/firebase";
import { compressImage } from "@/lib/compress-image";
import { slugify } from "@/lib/slug";

const MAX_UPLOAD = 25 * 1024 * 1024;
const CACHE = "public, max-age=31536000, immutable";
let counter = 0;

/** iPhone HEIC dosyalarını tarayıcı açabiliyorsa (Safari) JPG'ye çevirir. */
async function ensureWebImage(file) {
  if (/^image\/(jpeg|png|webp)$/.test(file.type)) return file;
  try {
    const bitmap = await createImageBitmap(file);
    const canvas = document.createElement("canvas");
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    canvas.getContext("2d").drawImage(bitmap, 0, 0);
    bitmap.close?.();
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.92));
    if (!blob) throw new Error();
    return new File([blob], file.name.replace(/\.[^.]+$/, ".jpg"), { type: "image/jpeg" });
  } catch {
    throw new Error(`${file.name} açılamadı. JPG, PNG veya WebP olarak kaydedip yeniden deneyin.`);
  }
}

async function put(file, path) {
  const fileRef = ref(storage, path);
  await uploadBytes(fileRef, file, { contentType: file.type, cacheControl: CACHE });
  return getDownloadURL(fileRef);
}

/** Ürün fotoğrafını büyük (1600 px) ve kart boyu (720 px) olarak yükler. */
export async function uploadProductImage(source, label = "") {
  if (source.size > MAX_UPLOAD) throw new Error(`${source.name} 25 MB'tan büyük.`);
  const file = await ensureWebImage(source);
  const [large, small] = await Promise.all([compressImage(file), compressImage(file, { maxSize: 720, quality: 0.78 })]);
  counter += 1;
  const stem = `public/products/${Date.now()}-${counter}-${slugify(label, 60) || slugify(file.name.replace(/\.[^.]+$/, ""), 60) || "urun"}`;
  const extension = (item) => (item.type === "image/png" ? "png" : item.type === "image/webp" ? "webp" : "jpg");
  const [url, thumb] = await Promise.all([put(large, `${stem}.${extension(large)}`), put(small, `${stem}-kucuk.${extension(small)}`)]);
  return { url, thumb };
}
