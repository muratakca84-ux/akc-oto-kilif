import "server-only";
import { DOCS_URL } from "@/lib/firestore-rest";
import { productImages } from "@/lib/product-gallery";
import { getServisHazirProducts } from "@/lib/servishazir";

/**
 * Ürün detay sayfası ve site haritası için sunucu tarafı ürün okuma.
 * Firestore "products" koleksiyonu REST ile (anahtarsız, herkese açık okuma kurallarıyla)
 * okunur; Servis Hazır ürünleri "servishazir-" önekli kimlikle gelir.
 * Hata durumunda null döner; sayfa istemci tarafında yeniden dener.
 */
const REVALIDATE_SECONDS = 300;

function decodeValue(value) {
  if (!value || typeof value !== "object") return null;
  if ("stringValue" in value) return value.stringValue;
  if ("integerValue" in value) return Number(value.integerValue);
  if ("doubleValue" in value) return Number(value.doubleValue);
  if ("booleanValue" in value) return value.booleanValue;
  if ("timestampValue" in value) return value.timestampValue;
  if ("nullValue" in value) return null;
  if ("arrayValue" in value) return (value.arrayValue.values || []).map(decodeValue);
  if ("mapValue" in value) return decodeFields(value.mapValue.fields || {});
  return null;
}

export function decodeFields(fields = {}) {
  return Object.fromEntries(Object.entries(fields).map(([key, value]) => [key, decodeValue(value)]));
}

function decodeDocument(document) {
  const id = String(document?.name || "").split("/").pop();
  return { id, ...decodeFields(document?.fields || {}) };
}

/** Yalnız güvenli, sitede gösterilen alanlar. */
function toPublicProduct(product) {
  const text = (key) => String(product[key] ?? "").trim();
  const images = productImages(product);
  return {
    id: product.id,
    source: product.source || "admin",
    title: String(product.title || "").trim(),
    category: String(product.category || "").trim(),
    material: String(product.material || "").trim(),
    brand: String(product.brand || "").trim(),
    description: String(product.description || "").trim(),
    imageUrl: images[0]?.url || "",
    thumbUrl: images[0]?.thumb || "",
    images,
    vehicleBrand: text("vehicleBrand"),
    vehicleModel: text("vehicleModel"),
    vehicleYears: text("vehicleYears"),
    color: text("color"),
    sku: text("sku"),
    features: Array.isArray(product.features) ? product.features.map(String).filter(Boolean) : [],
    seoTitle: text("seoTitle"),
    seoDescription: text("seoDescription"),
    updatedAt: typeof product.updatedAt === "string" ? product.updatedAt : "",
    sortOrder: Number(product.sortOrder ?? 10) || 0,
    showPrice: product.showPrice,
    priceAmount: product.priceAmount ?? "",
    discountPriceAmount: product.discountPriceAmount ?? "",
    priceText: product.priceText || "",
    currency: product.currency || "TRY",
    isFeatured: Boolean(product.isFeatured),
    isActive: product.isActive !== false,
    ...(product.source === "servishazir" ? { inStock: product.inStock === true } : {}),
  };
}

/**
 * Tek ürün. Dönüş: { product } bulundu, { notFound: true } kesin yok,
 * { error: true } okunamadı (istemci yeniden denesin).
 */
export async function getProductById(rawId) {
  const id = String(rawId || "").trim();
  if (!id || id.length > 200 || id.includes("/")) return { notFound: true };

  if (id.startsWith("servishazir-")) {
    const list = await getServisHazirProducts();
    const match = list.find((item) => item.id === id);
    return match ? { product: toPublicProduct(match) } : { notFound: true };
  }

  try {
    const response = await fetch(`${DOCS_URL}/products/${encodeURIComponent(id)}`, {
      headers: { accept: "application/json" },
      next: { revalidate: REVALIDATE_SECONDS, tags: ["akc-products"] },
      signal: AbortSignal.timeout(5000),
    });
    if (response.status === 404) return { notFound: true };
    if (!response.ok) return { error: true };
    const product = toPublicProduct(decodeDocument(await response.json()));
    if (!product.isActive || !product.title) return { notFound: true };
    return { product };
  } catch {
    return { error: true };
  }
}

/** Yayındaki tüm ürünler, panel sırasıyla (hata olursa boş liste). */
export async function listPublicProducts() {
  const results = [];
  try {
    let pageToken = "";
    do {
      const response = await fetch(`${DOCS_URL}/products?pageSize=300${pageToken ? `&pageToken=${encodeURIComponent(pageToken)}` : ""}`, {
        headers: { accept: "application/json" },
        next: { revalidate: REVALIDATE_SECONDS, tags: ["akc-products"] },
        signal: AbortSignal.timeout(8000),
      });
      if (!response.ok) break;
      const data = await response.json();
      results.push(...(data.documents || []).map((item) => toPublicProduct(decodeDocument(item))).filter((item) => item.isActive && item.title));
      pageToken = data.nextPageToken || "";
    } while (pageToken);
  } catch {
    // Sayfalar ürünsüz de üretilebilir.
  }
  results.sort((a, b) => a.sortOrder - b.sortOrder || a.title.localeCompare(b.title, "tr", { numeric: true }));
  const external = await getServisHazirProducts();
  return [...results, ...external.map(toPublicProduct)];
}
