import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import FloatingContactButtons from "@/components/FloatingContactButtons";
import Icon from "@/components/Icon";
import FaqSection from "@/components/seo/FaqSection";
import LinkGrid from "@/components/seo/LinkGrid";
import { absoluteUrl, breadcrumbJsonLd, BUSINESS, BUSINESS_ID, faqJsonLd, safeJsonLd, SERVED_AREAS, SERVICE_PAGES } from "@/lib/seo";
import { modelByKey } from "@/lib/seo-content/araclar";
import { DISTRICTS } from "@/lib/seo-content/ilceler";
import { webpSrc } from "@/lib/static-webp";
import { getGuide } from "@/lib/seo-content/rehber-index";

// Hizmet sayfalarından araç, ilçe ve rehber sayfalarına iç bağlantılar.
const SERVICE_LINKS = {
  "konya-oto-kilif": {
    vehicles: ["fiat/egea", "renault/clio", "toyota/corolla"],
    guides: ["araca-ozel-kilif-mi-hazir-kilif-mi", "koltuk-kilifi-fiyatlarini-ne-belirler"],
    districts: true,
  },
  "araca-ozel-oto-kilif": {
    vehicles: ["volkswagen/passat", "hyundai/tucson", "honda/civic"],
    guides: ["araca-ozel-kilif-mi-hazir-kilif-mi", "airbagli-koltuga-kilif-takilir-mi", "deri-suni-deri-kumas-koltuk-kilifi-karsilastirma"],
  },
  "oto-koltuk-doseme": {
    vehicles: ["fiat/linea", "opel/astra"],
    guides: ["oto-koltuk-doseme-mi-kilif-mi", "koltuk-kilifi-temizligi-ve-bakimi"],
    districts: true,
  },
  "ticari-arac-koltuk-kilifi": {
    vehicles: ["fiat/doblo", "ford/transit", "ford/transit-courier", "volkswagen/caddy", "citroen/berlingo"],
    guides: ["taksi-servis-araci-koltuk-kilifi-secimi"],
  },
};

export const dynamicParams = false;

const STEPS = [
  ["Araç bilgisi", "Marka, model, yıl ve koltuk tipi alınır."],
  ["Tasarım seçimi", "Malzeme, renk ve dikiş seçenekleri belirlenir."],
  ["Üretim planı", "Uygulama kapsamı, süre ve fiyat netleştirilir."],
  ["Profesyonel montaj", "Ürün araca kontrollü biçimde uygulanır."],
];

export function generateStaticParams() {
  return SERVICE_PAGES.map(({ slug }) => ({ slug }));
}

function getService(slug) {
  return SERVICE_PAGES.find((item) => item.slug === slug);
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const service = getService(slug);
  if (!service) return {};

  const path = `/hizmetler/${service.slug}`;
  return {
    title: service.seoTitle,
    description: service.description,
    alternates: { canonical: path },
    openGraph: {
      title: service.seoTitle,
      description: service.description,
      url: path,
      type: "website",
      images: [{ url: service.image, alt: `${service.title} uygulaması` }],
    },
    twitter: {
      card: "summary_large_image",
      title: service.seoTitle,
      description: service.description,
      images: [service.image],
    },
  };
}

export default async function ServicePage({ params }) {
  const { slug } = await params;
  const service = getService(slug);
  if (!service) notFound();

  const url = absoluteUrl(`/hizmetler/${service.slug}`);
  const whatsappUrl = `https://wa.me/${BUSINESS.whatsapp}?text=${encodeURIComponent(`Merhaba AKC Oto Kılıf, ${service.title} hizmeti için teklif almak istiyorum.`)}`;
  const phoneHref = `tel:+${BUSINESS.phone.replace(/\D/g, "")}`;
  const related = SERVICE_PAGES.filter((item) => item.slug !== service.slug);
  const links = SERVICE_LINKS[service.slug] || {};
  const deeper = [
    ...(links.vehicles || []).map(modelByKey).filter(Boolean).map((model) => ({
      href: `/arac/${model.brand}/${model.slug}`,
      title: `${model.fullName} koltuk kılıfı`,
      text: model.description,
    })),
    ...(links.districts
      ? DISTRICTS.map((district) => ({ href: `/konya/${district.slug}`, title: `${district.name} oto kılıf`, text: district.description }))
      : []),
    ...(links.guides || []).map(getGuide).filter(Boolean).map((guide) => ({
      href: `/rehber/${guide.slug}`,
      title: guide.title,
      text: guide.excerpt,
      cta: "Rehberi oku",
    })),
  ];
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Service",
        "@id": `${url}#service`,
        name: service.title,
        serviceType: service.title,
        description: service.description,
        url,
        image: absoluteUrl(service.image),
        provider: { "@id": BUSINESS_ID },
        areaServed: SERVED_AREAS.map((name) => ({ "@type": name === "Konya" ? "City" : "AdministrativeArea", name })),
        availableChannel: {
          "@type": "ServiceChannel",
          servicePhone: BUSINESS.phone,
          serviceUrl: url,
        },
      },
      breadcrumbJsonLd([
        { name: "Ana Sayfa", path: "/" },
        { name: service.title, path: `/hizmetler/${service.slug}` },
      ]),
      ...(service.faqs?.length ? [faqJsonLd(service.faqs, url)] : []),
    ],
  };

  return (
    <>
      <SiteHeader />
      <FloatingContactButtons />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }} />

      <main>
        <section className="page-hero page-hero--split">
          <div className="container page-hero-grid">
            <div>
              <nav className="breadcrumb" aria-label="İçerik yolu">
                <Link href="/">Ana Sayfa</Link>
                <Icon name="chevron" size={14} />
                <span>{service.title}</span>
              </nav>
              <p className="eyebrow">{service.eyebrow}</p>
              <h1>{service.heading}</h1>
              <p className="lead">{service.intro}</p>
              <div className="actions">
                <a className="btn btn-primary btn-lg" href={whatsappUrl} target="_blank" rel="noreferrer">
                  <Icon name="whatsapp" size={18} /> WhatsApp ile teklif alın
                </a>
                <a className="btn btn-outline btn-lg" href={phoneHref}>
                  <Icon name="phone" size={18} /> {BUSINESS.phone}
                </a>
              </div>
            </div>
            <div className="page-hero-media">
              <Image
                src={webpSrc(service.image)}
                alt={`${service.title} örnek uygulama`}
                width={1200}
                height={900}
                priority
                sizes="(max-width: 900px) 100vw, 46vw"
              />
            </div>
          </div>
        </section>

        <section className="section">
          <div className="container split split--text">
            <div className="split-copy" data-reveal>
              <p className="eyebrow">Kapsam</p>
              <h2>{service.title} hizmetinde neler sunuyoruz?</h2>
              <p>
                Doğru sonuç için araç bilgisi ve beklenti önce netleştirilir. Malzeme yalnızca görünümüne göre değil,
                kullanım yoğunluğu ve bakım ihtiyacına göre seçilir. Montajda koltuk formunun korunması ve temiz bitiş
                hedeflenir.
              </p>
              <p>
                Aracınıza özel notlar için <Link href="/araclar">marka ve modele göre koltuk kılıfı</Link> sayfalarına,
                karar vermeden önce merak edilenler için <Link href="/rehber">oto koltuk kılıfı rehberine</Link> göz atın.
              </p>
            </div>
            <ul className="check-list check-list--boxed" data-reveal="stagger">
              {service.benefits.map((benefit) => (
                <li key={benefit}>
                  <Icon name="check" size={18} />
                  {benefit}
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="section section-alt">
          <div className="container">
            <header className="section-head" data-reveal>
              <p className="eyebrow">Çalışma süreci</p>
              <h2>Bilgiden montaja dört adım.</h2>
            </header>
            <ol className="steps" data-reveal="stagger">
              {STEPS.map(([title, text]) => (
                <li key={title}>
                  <h3>{title}</h3>
                  <p>{text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <FaqSection title={`${service.title} hakkında sık sorulanlar`} faqs={service.faqs || []} />

        <LinkGrid
          eyebrow="Araçlar, bölgeler ve rehber"
          title="Aracınıza ve bölgenize göre devam edin"
          items={deeper}
          alt
        />

        <section className="section section-leather">
          <div className="container cta-band">
            <div data-reveal>
              <p className="eyebrow eyebrow--light">Konya · Karatay</p>
              <h2>Atölyeye gelmeden önce fiyat alın.</h2>
              <p>
                {BUSINESS.address}. Marka, model, yıl ve koltuk fotoğrafını WhatsApp&apos;tan göndererek uygun
                seçenekleri öğrenebilirsiniz.
              </p>
            </div>
            <a className="btn btn-light btn-lg" href={whatsappUrl} target="_blank" rel="noreferrer">
              Araç bilgisi gönderin <Icon name="arrow" size={18} />
            </a>
          </div>
        </section>

        <section className="section">
          <div className="container">
            <header className="section-head" data-reveal>
              <p className="eyebrow">Diğer hizmetler</p>
              <h2>Aracınız için diğer çözümler</h2>
            </header>
            <div className="related-grid" data-reveal="stagger">
              {related.map((item) => (
                <Link key={item.slug} className="related-card" href={`/hizmetler/${item.slug}`}>
                  <strong>{item.title}</strong>
                  <span>{item.description}</span>
                  <span className="link-arrow">
                    İncele <Icon name="arrow" size={16} />
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </>
  );
}
