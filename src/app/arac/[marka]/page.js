import { notFound } from "next/navigation";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import FloatingContactButtons from "@/components/FloatingContactButtons";
import Icon from "@/components/Icon";
import Breadcrumbs from "@/components/seo/Breadcrumbs";
import CtaBand from "@/components/seo/CtaBand";
import FaqSection from "@/components/seo/FaqSection";
import JsonLd from "@/components/seo/JsonLd";
import ProductSection from "@/components/ProductSection";
import { listItem } from "@/lib/product-gallery";
import { productsForBrand } from "@/lib/product-match";
import { listPublicProducts } from "@/lib/products";
import LinkGrid from "@/components/seo/LinkGrid";
import { BRANDS, getBrand, modelsOf } from "@/lib/seo-content/araclar";
import { absoluteUrl, breadcrumbJsonLd, BUSINESS, BUSINESS_ID, faqJsonLd, isThinProduct, itemListJsonLd, PHONE_HREF, whatsappLink, OG_IMAGE } from "@/lib/seo";

export const revalidate = 300;
export const dynamicParams = false;

export function generateStaticParams() {
  return BRANDS.map((brand) => ({ marka: brand.slug }));
}

export async function generateMetadata({ params }) {
  const { marka } = await params;
  const brand = getBrand(marka);
  if (!brand) return {};
  const path = `/arac/${brand.slug}`;
  return {
    title: { absolute: brand.seoTitle },
    description: brand.description,
    alternates: { canonical: path },
    openGraph: { title: brand.seoTitle, description: brand.description, url: path, type: "website", images: [OG_IMAGE] },
  };
}

export default async function BrandPage({ params }) {
  const { marka } = await params;
  const brand = getBrand(marka);
  if (!brand) notFound();

  const path = `/arac/${brand.slug}`;
  const url = absoluteUrl(path);
  const models = modelsOf(brand.slug);
  const products = productsForBrand(await listPublicProducts(), brand.slug).filter((item) => !isThinProduct(item)).slice(0, 6);
  const message = `Merhaba AKC Oto Kılıf, ${brand.name} aracım için koltuk kılıfı teklifi almak istiyorum. Model ve yıl: `;
  const crumbs = [
    { name: "Ana Sayfa", path: "/" },
    { name: "Araçlar", path: "/araclar" },
    { name: brand.name, path },
  ];

  const graph = [
    {
      "@type": "CollectionPage",
      "@id": `${url}#page`,
      name: `${brand.name} koltuk kılıfı`,
      description: brand.description,
      url,
      about: { "@id": BUSINESS_ID },
      hasPart: models.map((model) => ({
        "@type": "WebPage",
        name: `${model.fullName} koltuk kılıfı`,
        url: absoluteUrl(`/arac/${model.brand}/${model.slug}`),
      })),
    },
    breadcrumbJsonLd(crumbs),
    faqJsonLd(brand.faqs, url),
    ...itemListJsonLd(products),
  ];

  return (
    <>
      <SiteHeader />
      <FloatingContactButtons />
      <JsonLd graph={graph} />

      <main>
        <section className="page-hero">
          <div className="container">
            <Breadcrumbs items={crumbs} />
            <p className="eyebrow">{brand.name} · Araca özel dikim</p>
            <h1>{brand.name} koltuk kılıfı</h1>
            <p className="lead">{brand.intro}</p>
            <div className="actions">
              <a className="btn btn-primary btn-lg" href={whatsappLink(message)} target="_blank" rel="noreferrer">
                <Icon name="whatsapp" size={18} /> {brand.name} için teklif al
              </a>
              <a className="btn btn-outline btn-lg" href={PHONE_HREF}>
                <Icon name="phone" size={18} /> {BUSINESS.phone}
              </a>
            </div>
          </div>
        </section>

        <LinkGrid
          eyebrow="Modeller"
          title={`${brand.name} modellerine göre kılıf`}
          items={models.map((model) => ({
            href: `/arac/${model.brand}/${model.slug}`,
            title: `${model.fullName} koltuk kılıfı`,
            text: model.description,
            cta: "Modeli incele",
          }))}
        />

        <ProductSection title={`${brand.name} için kılıf modelleri`} products={products.map(listItem)} />

        <section className="section section-alt">
          <div className="container split split--text">
            <div className="split-copy">
              <p className="eyebrow">{brand.name} araçlarda kılıf</p>
              <h2>Bilmeniz gerekenler</h2>
              {brand.body.map((paragraph) => (
                <p key={paragraph.slice(0, 40)}>{paragraph}</p>
              ))}
            </div>
            <ul className="check-list check-list--boxed">
              {brand.points.map((point) => (
                <li key={point}>
                  <Icon name="check" size={18} />
                  {point}
                </li>
              ))}
            </ul>
          </div>
        </section>

        <FaqSection
          title={`${brand.name} koltuk kılıfı hakkında`}
          intro={`Listede olmayan bir ${brand.name} modeli için de araç bilgisini göndererek teklif alabilirsiniz.`}
          faqs={brand.faqs}
        />

        <CtaBand title={`${brand.name} aracınız için fiyat alın.`} message={message} />
      </main>

      <SiteFooter />
    </>
  );
}
