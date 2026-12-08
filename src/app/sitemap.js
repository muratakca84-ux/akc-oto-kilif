import { listPublicProducts } from "@/lib/products";
import { absoluteUrl, CONTENT_UPDATED, isThinProduct, SERVICE_PAGES, SITE_URL } from "@/lib/seo";
import { BRANDS, MODELS } from "@/lib/seo-content/araclar";
import { DISTRICTS } from "@/lib/seo-content/ilceler";
import { GUIDES, GUIDES_PUBLISHED } from "@/lib/seo-content/rehber-index";

// Next sitemap çıktısı adresleri XML için kaçırmıyor; "&" dosyayı bozar.
const xmlEscape = (value) => String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// Ürün listesi değiştikçe site haritası da saatlik tazelenir.
export const revalidate = 3600;

const CONTENT_LAST_MODIFIED = CONTENT_UPDATED;

export default async function sitemap() {
  const corePages = [
    {
      url: SITE_URL,
      lastModified: CONTENT_LAST_MODIFIED,
      changeFrequency: "weekly",
      priority: 1,
      images: [absoluteUrl("/images/hero-premium-seat-covers.jpg"), absoluteUrl("/images/seat-stitch-detail.jpg"), absoluteUrl("/images/suv-seat-cover-installation.jpg")],
    },
    {
      url: absoluteUrl("/urunler"),
      lastModified: CONTENT_LAST_MODIFIED,
      changeFrequency: "weekly",
      priority: 0.9,
      images: [absoluteUrl("/images/hero-premium-seat-covers.jpg")],
    },
    {
      url: absoluteUrl("/gizlilik"),
      lastModified: CONTENT_LAST_MODIFIED,
      changeFrequency: "yearly",
      priority: 0.2,
    },
    {
      url: absoluteUrl("/kvkk"),
      lastModified: CONTENT_LAST_MODIFIED,
      changeFrequency: "yearly",
      priority: 0.2,
    },
  ];

  const servicePages = SERVICE_PAGES.map((service) => ({
    url: absoluteUrl(`/hizmetler/${service.slug}`),
    lastModified: CONTENT_LAST_MODIFIED,
    changeFrequency: "monthly",
    priority: service.slug === "konya-oto-kilif" ? 0.95 : 0.85,
    images: [absoluteUrl(service.image)],
  }));

  const products = await listPublicProducts().catch(() => []);
  const productPages = products
    .filter((product) => product.id && !isThinProduct(product))
    .map((product) => ({
      url: absoluteUrl(`/urunler/${encodeURIComponent(product.id)}`),
      changeFrequency: "weekly",
      priority: 0.7,
      ...(/^https:\/\//.test(product.imageUrl || "") ? { images: [xmlEscape(product.imageUrl)] } : {}),
    }));

  const page = (path, priority, lastModified = CONTENT_UPDATED, changeFrequency = "monthly") => ({
    url: absoluteUrl(path),
    lastModified,
    changeFrequency,
    priority,
  });

  const contentPages = [
    page("/araclar", 0.8),
    ...BRANDS.map((brand) => page(`/arac/${brand.slug}`, 0.7)),
    ...MODELS.map((model) => page(`/arac/${model.brand}/${model.slug}`, 0.7)),
    page("/konya", 0.8),
    ...DISTRICTS.map((district) => page(`/konya/${district.slug}`, 0.8)),
    page("/rehber", 0.6, GUIDES_PUBLISHED, "weekly"),
    ...GUIDES.map((guide) => page(`/rehber/${guide.slug}`, 0.6, guide.updated || GUIDES_PUBLISHED)),
  ];

  return [...corePages.slice(0, 2), ...servicePages, ...contentPages, ...productPages, ...corePages.slice(2)];
}
