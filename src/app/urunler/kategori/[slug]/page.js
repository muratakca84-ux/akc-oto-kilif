import Link from "next/link";
import { notFound } from "next/navigation";
import FloatingContactButtons from "@/components/FloatingContactButtons";
import Icon from "@/components/Icon";
import ProductCatalog from "@/components/ProductCatalog";
import SiteFooter from "@/components/SiteFooter";
import SiteHeader from "@/components/SiteHeader";
import Breadcrumbs from "@/components/seo/Breadcrumbs";
import CtaBand from "@/components/seo/CtaBand";
import JsonLd from "@/components/seo/JsonLd";
import { listItem } from "@/lib/product-gallery";
import { listPublicProducts } from "@/lib/products";
import { absoluteUrl, breadcrumbJsonLd, BUSINESS_ID, isThinProduct, itemListJsonLd, OG_IMAGE } from "@/lib/seo";
import { PRODUCT_CATEGORY_PAGES } from "@/lib/seo-content/kategoriler";

export const revalidate = 300;
export const dynamicParams = false;

export function generateStaticParams() {
  return PRODUCT_CATEGORY_PAGES.map((page) => ({ slug: page.slug }));
}

async function load(params) {
  const { slug } = await params;
  const page = PRODUCT_CATEGORY_PAGES.find((item) => item.slug === slug);
  if (!page) return null;
  const products = (await listPublicProducts()).filter((item) => item.category === page.name);
  return { page, products, solid: products.filter((item) => !isThinProduct(item)), path: `/urunler/kategori/${slug}` };
}

export async function generateMetadata({ params }) {
  const data = await load(params);
  if (!data) return {};
  const { page, solid, path } = data;
  return {
    title: { absolute: page.seoTitle },
    description: page.description,
    alternates: { canonical: path },
    // Ürünü olmayan kategori ince içeriktir; ürün eklenince kendiliğinden dizine açılır.
    ...(solid.length ? {} : { robots: { index: false, follow: true } }),
    openGraph: { title: page.seoTitle, description: page.description, url: path, type: "website", images: [solid[0]?.imageUrl ? { url: solid[0].imageUrl } : OG_IMAGE] },
  };
}

export default async function CategoryPage({ params }) {
  const data = await load(params);
  if (!data) notFound();
  const { page, products, solid, path } = data;
  const crumbs = [
    { name: "Ana Sayfa", path: "/" },
    { name: "Ürünler", path: "/urunler" },
    { name: page.name, path },
  ];

  return (
    <>
      <SiteHeader />
      <FloatingContactButtons />
      <JsonLd
        graph={[
          { "@type": "CollectionPage", "@id": `${absoluteUrl(path)}#page`, name: page.heading, description: page.description, url: absoluteUrl(path), about: { "@id": BUSINESS_ID } },
          breadcrumbJsonLd(crumbs),
          ...itemListJsonLd(solid),
        ]}
      />
      <main>
        <section className="page-hero">
          <div className="container">
            <Breadcrumbs items={crumbs} />
            <h1>{page.heading}</h1>
            <p className="lead">{page.intro}</p>
            <Link className="link-arrow" href={page.link[0]}>
              {page.link[1]} <Icon name="arrow" size={16} />
            </Link>
          </div>
        </section>
        <section className="section section--tight">
          <div className="container">
            {products.length ? (
              <ProductCatalog products={products.map(listItem)} showCategories={false} />
            ) : (
              <p className="catalog-empty">
                Bu gruptaki modeller hazırlanıyor. <Link href="/urunler">Tüm ürünlere bakın</Link> ya da aracınızı yazıp teklif alın.
              </p>
            )}
          </div>
        </section>
        <CtaBand title="Aradığınız model burada yok mu?" message={`Merhaba AKC Oto Kılıf, ${page.heading} için bilgi almak istiyorum. Aracım: `} />
      </main>
      <SiteFooter />
    </>
  );
}
