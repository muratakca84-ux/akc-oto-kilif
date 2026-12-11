import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import FloatingContactButtons from "@/components/FloatingContactButtons";
import Icon from "@/components/Icon";
import Breadcrumbs from "@/components/seo/Breadcrumbs";
import CtaBand from "@/components/seo/CtaBand";
import JsonLd from "@/components/seo/JsonLd";
import { GUIDES } from "@/lib/seo-content/rehber-index";
import { absoluteUrl, breadcrumbJsonLd, BUSINESS_ID, OG_IMAGE } from "@/lib/seo";

const TITLE = "Oto Koltuk Kılıfı Rehberi";
const DESCRIPTION =
  "Koltuk kılıfı seçerken bilmeniz gerekenler: araca özel ve hazır kılıf farkı, deri ve kumaş karşılaştırması, airbag'li koltuklar, fiyat etkenleri, bakım.";

export const metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/rehber" },
  openGraph: { title: `${TITLE} | AKC Oto Kılıf`, description: DESCRIPTION, url: "/rehber", type: "website", images: [OG_IMAGE] },
};

const crumbs = [
  { name: "Ana Sayfa", path: "/" },
  { name: "Rehber", path: "/rehber" },
];

export default function GuidesIndex() {
  const url = absoluteUrl("/rehber");
  const graph = [
    {
      "@type": "CollectionPage",
      "@id": `${url}#page`,
      name: TITLE,
      description: DESCRIPTION,
      url,
      publisher: { "@id": BUSINESS_ID },
      hasPart: GUIDES.map((guide) => ({
        "@type": "Article",
        headline: guide.title,
        url: absoluteUrl(`/rehber/${guide.slug}`),
      })),
    },
    breadcrumbJsonLd(crumbs),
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
            <p className="eyebrow">Rehber</p>
            <h1>Oto koltuk kılıfı rehberi</h1>
            <p className="lead">
              Kılıf ya da döşeme kararını vermeden önce merak edilenleri, atölyede en sık duyduğumuz sorular üzerinden
              anlattık. Fiyat listesi yerine, fiyatı neyin belirlediğini ve doğru seçimi nasıl yapacağınızı bulacaksınız.
            </p>
          </div>
        </section>

        <section className="section section--tight">
          <div className="container">
            <div className="related-grid">
              {GUIDES.map((guide) => (
                <Link key={guide.slug} className="related-card" href={`/rehber/${guide.slug}`}>
                  <strong>{guide.title}</strong>
                  <span>{guide.excerpt}</span>
                  <span className="link-arrow">
                    {guide.readMinutes} dk okuma <Icon name="arrow" size={16} />
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>

        <CtaBand />
      </main>

      <SiteFooter />
    </>
  );
}
