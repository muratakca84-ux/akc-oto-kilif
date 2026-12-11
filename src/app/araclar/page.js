import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import FloatingContactButtons from "@/components/FloatingContactButtons";
import Icon from "@/components/Icon";
import Breadcrumbs from "@/components/seo/Breadcrumbs";
import CtaBand from "@/components/seo/CtaBand";
import JsonLd from "@/components/seo/JsonLd";
import { BRANDS, modelsOf } from "@/lib/seo-content/araclar";
import { absoluteUrl, breadcrumbJsonLd, BUSINESS_ID, OG_IMAGE } from "@/lib/seo";

const TITLE = "Marka ve Modele Göre Koltuk Kılıfı | Konya";
const DESCRIPTION =
  "Fiat, Renault, Toyota, Volkswagen, Ford, Hyundai ve daha fazlası: aracınızın marka ve modeline özel koltuk kılıfı, Konya Karatay'da randevulu montaj.";

export const metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/araclar" },
  openGraph: { title: `${TITLE} | AKC Oto Kılıf`, description: DESCRIPTION, url: "/araclar", type: "website", images: [OG_IMAGE] },
};

const crumbs = [
  { name: "Ana Sayfa", path: "/" },
  { name: "Araçlar", path: "/araclar" },
];

export default function VehiclesHub() {
  const url = absoluteUrl("/araclar");
  const graph = [
    {
      "@type": "CollectionPage",
      "@id": `${url}#page`,
      name: "Marka ve modele göre oto koltuk kılıfı",
      description: DESCRIPTION,
      url,
      about: { "@id": BUSINESS_ID },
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
            <p className="eyebrow">Araç markaları</p>
            <h1>Marka ve modele göre oto koltuk kılıfı</h1>
            <p className="lead">
              Aynı adı taşıyan iki araç bile model yılına, gövde tipine ve donanım paketine göre farklı koltuklara sahip
              olabilir. Aşağıda Konya&apos;da en sık gördüğümüz araçlar için hazırladığımız sayfaları bulabilirsiniz; her
              birinde o aracın koltuk yapısında dikkat ettiğimiz noktalar, malzeme önerileri ve sık sorulan sorular var.
            </p>
          </div>
        </section>

        <section className="section section--tight">
          <div className="container">
            <div className="brand-grid">
              {BRANDS.map((brand) => (
                <article key={brand.slug} className="brand-card">
                  <h2>
                    <Link href={`/arac/${brand.slug}`}>{brand.name} koltuk kılıfı</Link>
                  </h2>
                  <ul>
                    {modelsOf(brand.slug).map((model) => (
                      <li key={model.slug}>
                        <Link href={`/arac/${model.brand}/${model.slug}`}>
                          {model.fullName} <Icon name="arrow" size={14} />
                        </Link>
                      </li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="section section-alt">
          <div className="container container--narrow prose">
            <h2>Aracınız listede yok mu?</h2>
            <p>
              Bu liste, en sık sorulan araçlardan oluşuyor; çalıştığımız araçlar bunlarla sınırlı değil. Binek, SUV, hafif
              ticari, minibüs ve panelvan fark etmeksizin, aracınızın marka, model ve yılını, koltukların önden ve yandan
              fotoğraflarını gönderdiğinizde size uygun seçenekleri söyleyebiliriz.
            </p>
            <p>
              Hazır kılıf ile araca özel kılıf arasındaki farkı merak ediyorsanız{" "}
              <Link href="/rehber/araca-ozel-kilif-mi-hazir-kilif-mi">bu karşılaştırmayı</Link> okuyabilir, ticari
              araçlar için <Link href="/hizmetler/ticari-arac-koltuk-kilifi">ticari araç koltuk kılıfı</Link> sayfasına
              göz atabilirsiniz.
            </p>
          </div>
        </section>

        <CtaBand />
      </main>

      <SiteFooter />
    </>
  );
}
