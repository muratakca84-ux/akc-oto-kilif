import HomeClient from "@/components/home/HomeClient";
import SeoStructuredData from "@/components/SeoStructuredData";
import { listItem } from "@/lib/product-gallery";
import { listPublicProducts } from "@/lib/products";
import { productsForModel } from "@/lib/product-match";
import { isThinProduct } from "@/lib/seo";
import { BRANDS, modelsOf } from "@/lib/seo-content/araclar";
import { getSiteSettingsServer } from "@/lib/site-settings-server";
import { SITE_FALLBACK } from "@/lib/site-config";

// Panel ayarları 5 dakikada bir sunucuda tazelenir; tarayıcı yine canlı dinler.
export const revalidate = 300;

const TITLE = "Konya Oto Kılıf | Araca Özel Koltuk Kılıfı ve Döşeme – AKC";
const DESCRIPTION =
  "Konya Karatay'da araca özel oto koltuk kılıfı, koltuk döşeme ve atölyede montaj. Binek, SUV, taksi ve ticari araçlar için WhatsApp'tan hızlı teklif alın.";

export const metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: "/" },
  openGraph: { title: TITLE, description: DESCRIPTION, url: "/", type: "website" },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
};

export default async function Home() {
  const [{ settings }, products] = await Promise.all([getSiteSettingsServer(), listPublicProducts()]);
  const solid = products.filter((item) => !isThinProduct(item));
  // Önce panelde "öne çıkan" işaretli olanlar.
  const featured = [...solid.filter((item) => item.isFeatured), ...solid.filter((item) => !item.isFeatured)].slice(0, 6);
  const faqs = (Array.isArray(settings.faqs) && settings.faqs.length ? settings.faqs : SITE_FALLBACK.faqs).filter(
    (item) => item?.q && item?.a
  );

  // "Aracınızı seçin" kutusu: yalnız ad ve bağlantı bilgisi tarayıcıya gider.
  const vehicles = BRANDS.map((brand) => ({
    slug: brand.slug,
    name: brand.name,
    models: modelsOf(brand.slug).map((model) => ({
      slug: model.slug,
      name: model.name,
      bodyTypes: model.bodyTypes || "",
      products: productsForModel(solid, model).length,
    })),
  }));

  return (
    <>
      <SeoStructuredData settings={settings} faqs={faqs} />
      <HomeClient initialSettings={settings} faqs={faqs} products={featured.map(listItem)} vehicles={vehicles} />
    </>
  );
}
