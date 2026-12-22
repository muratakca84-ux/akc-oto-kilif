import { slugify } from "@/lib/slug";
import { MODELS } from "@/lib/seo-content/araclar";

const modelNames = (product) => String(product.vehicleModel || "").split(/[,;/]+/).map((item) => slugify(item)).filter(Boolean);

/** Kayıtlı model adı ("Taliant", "Symbol / Taliant", "Egea Cross") araç sayfasıyla eşleşiyor mu? */
function fitsModel(name, model) {
  const names = [model.slug, slugify(model.name), ...model.name.split(/[/,]| ve /).map((item) => slugify(item))].filter(Boolean);
  return names.some((item) => name === item || name.startsWith(`${item}-`));
}

/** Ürünün sitede sayfası olan araçları (iç bağlantı için). */
export function vehiclePagesOf(product) {
  const brand = slugify(product.vehicleBrand);
  if (!brand) return [];
  const names = modelNames(product);
  return MODELS.filter((model) => model.brand === brand && names.some((name) => fitsModel(name, model)));
}

export function productsForModel(products, model) {
  return products.filter((product) => slugify(product.vehicleBrand) === model.brand && modelNames(product).some((name) => fitsModel(name, model)));
}

export function productsForBrand(products, brandSlug) {
  return products.filter((product) => slugify(product.vehicleBrand) === brandSlug);
}

/** Benzer ürünler: aynı araç > aynı kategori > aynı malzeme. */
export function similarProducts(products, product, count = 3) {
  const score = (item) =>
    (product.vehicleBrand && item.vehicleBrand === product.vehicleBrand ? 4 : 0) +
    (product.vehicleModel && item.vehicleModel === product.vehicleModel ? 4 : 0) +
    (item.category === product.category ? 2 : 0) +
    (item.material && item.material === product.material ? 1 : 0);
  return products
    .filter((item) => item.id !== product.id)
    .map((item) => [score(item), item])
    .filter(([value]) => value > 0)
    .sort((a, b) => b[0] - a[0])
    .slice(0, count)
    .map(([, item]) => item);
}
