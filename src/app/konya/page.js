import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import FloatingContactButtons from "@/components/FloatingContactButtons";
import Icon from "@/components/Icon";
import Breadcrumbs from "@/components/seo/Breadcrumbs";
import CtaBand from "@/components/seo/CtaBand";
import JsonLd from "@/components/seo/JsonLd";
import LinkGrid from "@/components/seo/LinkGrid";
import { DISTRICTS } from "@/lib/seo-content/ilceler";
import { absoluteUrl, breadcrumbJsonLd, BUSINESS, BUSINESS_ID, OG_IMAGE } from "@/lib/seo";
import { getContact } from "@/lib/site-config";

const TITLE = "Konya Oto Kılıf: Karatay, Selçuklu ve Meram";
const DESCRIPTION =
  "Konya'nın merkez ilçelerinden araca özel oto kılıf ve koltuk döşeme: tek atölyemiz Karatay Fetih Caddesi'nde. Fotoğrafla teklif, randevulu montaj.";

export const metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/konya" },
  openGraph: { title: `${TITLE} | AKC Oto Kılıf`, description: DESCRIPTION, url: "/konya", type: "website", images: [OG_IMAGE] },
};

const crumbs = [
  { name: "Ana Sayfa", path: "/" },
  { name: "Konya", path: "/konya" },
];

export default function KonyaHub() {
  const url = absoluteUrl("/konya");
  const contact = getContact();
  const graph = [
    {
      "@type": "CollectionPage",
      "@id": `${url}#page`,
      name: "Konya'da ilçelere göre oto kılıf",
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
            <p className="eyebrow">Konya bölgeleri</p>
            <h1>Konya&apos;da oto kılıf ve koltuk döşeme</h1>
            <p className="lead">
              AKC Oto Kılıf&apos;ın tek atölyesi Karatay&apos;dadır: {BUSINESS.address}. Konya&apos;nın her yerinden
              teklifi fotoğrafla uzaktan veriyor, montajı atölyede randevuyla yapıyoruz. İlçenize göre ulaşım ve sık
              karşılaştığımız ihtiyaçları aşağıdaki sayfalarda topladık.
            </p>
            <div className="actions">
              <a className="btn btn-outline btn-lg" href={contact.directionsUrl} target="_blank" rel="noreferrer">
                <Icon name="route" size={18} /> Atölyeye yol tarifi
              </a>
            </div>
          </div>
        </section>

        <LinkGrid
          eyebrow="İlçeler"
          title="Bulunduğunuz ilçeyi seçin"
          items={DISTRICTS.map((district) => ({
            href: `/konya/${district.slug}`,
            title: `${district.name} oto kılıf`,
            text: district.description,
          }))}
        />

        <section className="section section-alt">
          <div className="container container--narrow prose">
            <h2>Diğer ilçelerden ve il dışından</h2>
            <p>
              Karatay, Selçuklu ve Meram dışındaki ilçelerden gelen müşterilerimiz de oluyor. Uzaktan geliyorsanız, atölyeye
              bir kez gelmek için teklif ve malzeme seçimini WhatsApp üzerinden önceden tamamlamanızı öneririz. Filo ve
              toplu işlerde planlama ayrıca konuşulur.
            </p>
            <p>
              Aracınıza özel sayfayı <Link href="/araclar">marka ve model listesinden</Link> bulabilir, hizmet
              ayrıntıları için <Link href="/hizmetler/konya-oto-kilif">Konya oto kılıf</Link> sayfasına bakabilirsiniz.
            </p>
          </div>
        </section>

        <CtaBand />
      </main>

      <SiteFooter />
    </>
  );
}
