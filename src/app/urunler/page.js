import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import ProductCatalog from "@/components/ProductCatalog";
import FloatingContactButtons from "@/components/FloatingContactButtons";
import Icon from "@/components/Icon";
import JsonLd from "@/components/seo/JsonLd";
import { breadcrumbJsonLd, isThinProduct, itemListJsonLd } from "@/lib/seo";
import { listItem } from "@/lib/product-gallery";
import { listPublicProducts } from "@/lib/products";
import { PRODUCT_CATEGORY_PAGES } from "@/lib/seo-content/kategoriler";

// Firestore ve Servis Hazır ürünleri 5 dakikada bir tazelenir.
export const revalidate = 300;

export default async function ProductsPage() {
  const products = await listPublicProducts();
  const solid = products.filter((item) => !isThinProduct(item));
  const categories = PRODUCT_CATEGORY_PAGES.filter((page) => solid.some((item) => item.category === page.name));
  return (
    <>
      <SiteHeader />
      <FloatingContactButtons />
      <JsonLd
        graph={[
          breadcrumbJsonLd([
            { name: "Ana Sayfa", path: "/" },
            { name: "Ürünler", path: "/urunler" },
          ]),
          ...itemListJsonLd(solid),
        ]}
      />

      <main>
        <section className="page-hero">
          <div className="container">
            <nav className="breadcrumb" aria-label="İçerik yolu">
              <Link href="/">Ana Sayfa</Link>
              <Icon name="chevron" size={14} />
              <span>Ürünler</span>
            </nav>
            <h1>Oto kılıf ve döşeme ürünleri</h1>
            <p className="lead">
              Araç tipinize uygun kılıf ve döşeme seçeneklerini inceleyin. Fiyatı belirtilmeyen ürünlerde
              aracınızın marka, model ve yıl bilgisiyle net fiyat veriyoruz. Aracınıza özel notlar için{" "}
              <Link href="/araclar">marka ve modele göre koltuk kılıfı</Link> sayfalarına bakabilirsiniz.
            </p>
          </div>
        </section>

        <section className="section section--tight">
          <div className="container">
            <ProductCatalog products={products.map(listItem)} />
            {categories.length ? (
              <nav className="category-links" aria-label="Araç tipine göre ürünler">
                {categories.map((page) => (
                  <Link key={page.slug} href={`/urunler/kategori/${page.slug}`}>
                    {page.heading}
                  </Link>
                ))}
              </nav>
            ) : null}
          </div>
        </section>

        <section className="section section-alt section--tight">
          <div className="container note-grid">
            <div>
              <Icon name="ruler" size={24} />
              <h3>Araca özel ölçü</h3>
              <p>Tüm ürünler aracınızın koltuk yapısına göre hazırlanır.</p>
            </div>
            <div>
              <Icon name="wrench" size={24} />
              <h3>Montaj dahil</h3>
              <p>Uygulama Karatay&apos;daki atölyemizde randevu ile yapılır.</p>
            </div>
            <div>
              <Icon name="shield" size={24} />
              <h3>Net teklif</h3>
              <p>Malzeme, süre ve fiyat işe başlamadan paylaşılır.</p>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </>
  );
}
