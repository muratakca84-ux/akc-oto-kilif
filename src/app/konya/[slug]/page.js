import { notFound } from "next/navigation";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import FloatingContactButtons from "@/components/FloatingContactButtons";
import Icon from "@/components/Icon";
import Breadcrumbs from "@/components/seo/Breadcrumbs";
import CtaBand from "@/components/seo/CtaBand";
import FaqSection from "@/components/seo/FaqSection";
import JsonLd from "@/components/seo/JsonLd";
import LinkGrid from "@/components/seo/LinkGrid";
import { modelByKey } from "@/lib/seo-content/araclar";
import { DISTRICTS, getDistrict } from "@/lib/seo-content/ilceler";
import { getGuide } from "@/lib/seo-content/rehber-index";
import { absoluteUrl, breadcrumbJsonLd, BUSINESS, BUSINESS_ID, faqJsonLd, PHONE_HREF, whatsappLink, OG_IMAGE } from "@/lib/seo";
import { getContact } from "@/lib/site-config";

export const dynamicParams = false;

export function generateStaticParams() {
  return DISTRICTS.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const district = getDistrict(slug);
  if (!district) return {};
  const path = `/konya/${district.slug}`;
  return {
    title: { absolute: district.seoTitle },
    description: district.description,
    alternates: { canonical: path },
    openGraph: { title: district.seoTitle, description: district.description, url: path, type: "website", images: [OG_IMAGE] },
  };
}

export default async function DistrictPage({ params }) {
  const { slug } = await params;
  const district = getDistrict(slug);
  if (!district) notFound();

  const path = `/konya/${district.slug}`;
  const url = absoluteUrl(path);
  const contact = getContact();
  const origin = `${district.name}, Konya`;
  const directions = `${contact.directionsUrl}&origin=${encodeURIComponent(origin)}`;
  const message = `Merhaba AKC Oto Kılıf, ${district.name}'dan yazıyorum. Aracım için koltuk kılıfı teklifi almak istiyorum.`;
  const crumbs = [
    { name: "Ana Sayfa", path: "/" },
    { name: "Konya", path: "/konya" },
    { name: `${district.name} oto kılıf`, path },
  ];

  const related = [
    ...district.relatedVehicles.map(modelByKey).filter(Boolean).map((model) => ({
      href: `/arac/${model.brand}/${model.slug}`,
      title: `${model.fullName} koltuk kılıfı`,
      text: model.description,
    })),
    ...district.relatedGuides.map(getGuide).filter(Boolean).map((guide) => ({
      href: `/rehber/${guide.slug}`,
      title: guide.title,
      text: guide.excerpt,
      cta: "Rehberi oku",
    })),
  ];
  const others = DISTRICTS.filter((item) => item.slug !== district.slug);

  const graph = [
    {
      "@type": "WebPage",
      "@id": `${url}#page`,
      name: district.seoTitle,
      description: district.description,
      url,
      about: { "@id": BUSINESS_ID },
      spatialCoverage: { "@type": "AdministrativeArea", name: `${district.name}, Konya` },
    },
    breadcrumbJsonLd(crumbs),
    faqJsonLd(district.faqs, url),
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
            <p className="eyebrow">Konya · {district.name}</p>
            <h1>{district.heading}</h1>
            <p className="lead">{district.intro}</p>
            <div className="actions">
              <a className="btn btn-primary btn-lg" href={whatsappLink(message)} target="_blank" rel="noreferrer">
                <Icon name="whatsapp" size={18} /> WhatsApp ile teklif alın
              </a>
              <a className="btn btn-outline btn-lg" href={directions} target="_blank" rel="noreferrer">
                <Icon name="route" size={18} /> {district.name}&apos;dan yol tarifi
              </a>
            </div>
          </div>
        </section>

        <section className="section section--tight">
          <article className="container container--narrow prose">
            {district.sections.map((section) => (
              <section key={section.heading}>
                <h2>{section.heading}</h2>
                {section.paragraphs.map((paragraph) => (
                  <p key={paragraph.slice(0, 40)}>{paragraph}</p>
                ))}
                {section.list ? (
                  <ul className="check-list">
                    {section.list.map((item) => (
                      <li key={item}>
                        <Icon name="check" size={18} />
                        {item}
                      </li>
                    ))}
                  </ul>
                ) : null}
              </section>
            ))}
            <h2>Atölye adresi</h2>
            <p>
              {BUSINESS.address} · Telefon: <a href={PHONE_HREF}>{BUSINESS.phone}</a> ·{" "}
              <a href={directions} target="_blank" rel="noreferrer">
                Google Haritalar&apos;da yol tarifi
              </a>
            </p>
          </article>
        </section>

        <FaqSection title={`${district.name}'dan sık sorulanlar`} faqs={district.faqs} alt />

        <CtaBand title={`${district.name}'dan teklif alın.`} message={message} />

        <LinkGrid eyebrow="İlgili sayfalar" title={`${district.name}'da sık sorulan araçlar ve rehberler`} items={related} />

        <LinkGrid
          eyebrow="Diğer bölgeler"
          title="Konya'nın diğer ilçeleri"
          alt
          items={[
            ...others.map((item) => ({ href: `/konya/${item.slug}`, title: `${item.name} oto kılıf`, text: item.description })),
            { href: "/hizmetler/konya-oto-kilif", title: "Konya oto kılıf hizmeti", text: "Hizmet kapsamı, süreç ve sık sorulan sorular." },
          ]}
        />
      </main>

      <SiteFooter />
    </>
  );
}
