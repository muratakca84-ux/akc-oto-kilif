"use client";

/* eslint-disable @next/next/no-img-element */

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { collection, limit, onSnapshot, orderBy, query } from "firebase/firestore";
import { db } from "@/lib/firebase";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import FloatingContactButtons from "@/components/FloatingContactButtons";
import Icon from "@/components/Icon";
import ProductSection from "@/components/ProductSection";
import GalleryLightbox from "@/components/home/GalleryLightbox";
import LeadForm, { EMPTY_LEAD_FORM } from "@/components/home/LeadForm";
import MaterialPicker from "@/components/home/MaterialPicker";
import Reviews from "@/components/home/Reviews";
import { SERVICE_PAGES } from "@/lib/seo";
import { getContact, SITE_FALLBACK } from "@/lib/site-config";
import { webpSrc } from "@/lib/static-webp";
import { useSiteSettings } from "@/lib/use-site-settings";

const FALLBACK_GALLERY = [
  { title: "Siyah ve konyak deri kombinasyon", tag: "Binek", imageUrl: "/images/hero-premium-seat-covers.jpg" },
  { title: "Kontrast dikiş detayı", tag: "Detay", imageUrl: "/images/seat-stitch-detail.jpg" },
  { title: "Gri ve grafit SUV uygulaması", tag: "SUV", imageUrl: "/images/suv-seat-cover-installation.jpg" },
];

const KEY_FACTS = [
  { title: "Model uyumlu ölçü", text: "Marka, model ve yıla göre kesim" },
  { title: "Airbag uyumlu dikim", text: "Yan hava yastığı bölgesi açık kalır" },
  { title: "Atölyede montaj", text: "Karatay'da randevulu uygulama" },
  { title: "Filo çözümleri", text: "Taksi, servis ve ticari araçlar" },
];

const PROMISES = [
  { title: "Araç uyumu kontrolü", text: "Marka, model, yıl ve koltuk yapısı uygulamadan önce netleştirilir." },
  { title: "Şeffaf teklif", text: "Malzeme, kapsam, süre ve fiyat işe başlamadan yazılı olarak paylaşılır." },
  { title: "Temiz montaj", text: "Koltuk formunu koruyan, gergin ve düzgün bir bitiş hedeflenir." },
  { title: "Satış sonrası destek", text: "Uygulama sonrası kullanım ve bakım konusunda destek verilir." },
];

function listOr(value, fallback) {
  return Array.isArray(value) && value.length ? value : fallback;
}

const HUBS = [
  {
    href: "/araclar",
    title: "Marka ve modele göre kılıf",
    text: "Fiat Egea'dan Ford Transit'e, en sık gelen araçların koltuk yapısı ve malzeme önerileri.",
    cta: "Aracınızı bulun",
  },
  {
    href: "/konya",
    title: "Konya'nın ilçelerinden atölyeye",
    text: "Karatay, Selçuklu ve Meram'dan ulaşım, randevu ve sık karşılaşılan ihtiyaçlar.",
    cta: "Bölgenizi seçin",
  },
  {
    href: "/rehber",
    title: "Koltuk kılıfı rehberi",
    text: "Araca özel mi hazır mı, deri mi kumaş mı, airbag'li koltuklar ve fiyatı belirleyen etkenler.",
    cta: "Rehberi okuyun",
  },
];

// Hero görseli: yerel dosya ya da Firebase Storage; diğer kaynaklar optimize edilmeden verilir.
function isOptimizable(src) {
  return typeof src === "string" && (src.startsWith("/") || src.startsWith("https://firebasestorage.googleapis.com/"));
}

export default function HomeClient({ initialSettings, faqs: serverFaqs, products = [] }) {
  const settings = useSiteSettings(initialSettings);
  const contact = getContact(settings);
  const [galleryItems, setGalleryItems] = useState([]);
  const [form, setForm] = useState(EMPTY_LEAD_FORM);

  useEffect(() => {
    const galleryQuery = query(collection(db, "gallery"), orderBy("sortOrder", "asc"), limit(60));
    return onSnapshot(
      galleryQuery,
      (snapshot) =>
        setGalleryItems(
          snapshot.docs.map((item) => ({ id: item.id, ...item.data() })).filter((item) => item.isActive !== false)
        ),
      () => setGalleryItems([])
    );
  }, []);

  const vehicleGroups = listOr(settings.vehicleGroups, SITE_FALLBACK.vehicleGroups);
  const advantages = listOr(settings.advantages, SITE_FALLBACK.advantages);
  const processSteps = listOr(settings.processSteps, SITE_FALLBACK.processSteps);
  // Panelden özel görsel seçilmediyse dikiş detayı fotoğrafı gösterilir.
  const showcaseImage = webpSrc(
    settings.showcaseImageUrl && settings.showcaseImageUrl !== SITE_FALLBACK.showcaseImageUrl
      ? settings.showcaseImageUrl
      : "/images/seat-stitch-detail.jpg"
  );
  const faqs = listOr(settings.faqs, serverFaqs || SITE_FALLBACK.faqs).filter((item) => item?.q && item?.a);
  // Konum satırı H1'in görünür parçasıdır; panel metni Konya içermiyorsa varsayılan kullanılır.
  const place = /konya/i.test(settings.heroEyebrow || "") ? settings.heroEyebrow : SITE_FALLBACK.heroEyebrow;
  const heroRaw = settings.heroImageUrl || SITE_FALLBACK.heroImageUrl;
  // Varsayılan hero fotoğrafı WebP kopyasından (LCP görseli); panelden başka görsel seçilirse o kullanılır.
  const heroSrc = webpSrc(heroRaw);

  const gallery = useMemo(() => {
    const uploaded = galleryItems.filter(
      (item) => item.imageUrl && !/logo/i.test(`${item.title || ""} ${item.imageUrl}`)
    );
    const seen = new Set();
    return [...uploaded, ...FALLBACK_GALLERY]
      .filter((item) => (seen.has(item.imageUrl) ? false : seen.add(item.imageUrl)))
      .slice(0, 7);
  }, [galleryItems]);

  // Malzeme seçicisinden gelen seçimi teklif formunun mesajına ekler.
  function applyChoice(text) {
    setForm((current) => {
      const rest = current.message
        .split("\n")
        .filter((line) => !/^(Malzeme|Renk): /.test(line))
        .join("\n")
        .trim();
      return { ...current, message: rest ? `${text}\n${rest}` : `${text}\n` };
    });
  }

  return (
    <>
      <SiteHeader />
      <FloatingContactButtons />

      <main id="top">
        {/* HERO */}
        <section className="hero">
          <div className="hero-media">
            <Image
              src={heroSrc}
              alt="Siyah ve konyak deri, araca özel dikilmiş oto koltuk kılıfı"
              fill
              priority
              fetchPriority="high"
              sizes="(max-width: 980px) 100vw, 66vw"
              unoptimized={!isOptimizable(heroSrc)}
            />
          </div>
          <div className="container hero-grid">
            <div className="hero-copy">
              <h1>
                <span className="hero-place">{place}</span>
                {settings.heroTitle}
              </h1>
              <p className="lead">{settings.heroSubtitle}</p>
              <div className="actions">
                <Link className="btn btn-primary btn-lg" href="#iletisim">
                  Teklif alın <Icon name="arrow" size={18} />
                </Link>
                <a className="btn btn-outline btn-lg" href={contact.whatsappHref()} target="_blank" rel="noreferrer">
                  <Icon name="whatsapp" size={18} /> WhatsApp
                </a>
              </div>
              <a className="hero-phone" href={contact.phoneHref}>
                <span>ya da hemen arayın</span>
                <strong>{contact.phoneDisplay}</strong>
              </a>
            </div>
          </div>
        </section>

        <section className="facts-band" aria-label="Öne çıkanlar">
          <div className="container">
            <ul className="facts" data-reveal="stagger">
              {KEY_FACTS.map((item) => (
                <li key={item.title}>
                  <strong>{item.title}</strong>
                  <span>{item.text}</span>
                </li>
              ))}
            </ul>
            <p className="vehicle-line">
              <span>Hizmet verdiğimiz araçlar:</span> {vehicleGroups.join(" · ")}
            </p>
          </div>
        </section>

        {/* HİZMETLER */}
        <section id="hizmetler" className="section">
          <div className="container">
            <header className="section-head section-head--row" data-reveal>
              <div>
                <p className="eyebrow">{settings.servicesEyebrow}</p>
                <h2>{settings.servicesTitle}</h2>
              </div>
              <p>{settings.servicesText}</p>
            </header>

            <ul className="service-list" data-reveal="stagger">
              {SERVICE_PAGES.map((service) => (
                <li key={service.slug}>
                  <Link className="service-row" href={`/hizmetler/${service.slug}`}>
                    <span className="service-row-media">
                      <Image src={webpSrc(service.image)} alt="" width={480} height={320} loading="lazy" sizes="(max-width: 980px) 45vw, 240px" />
                    </span>
                    <span className="service-row-title">{service.title}</span>
                    <span className="service-row-text">{service.description}</span>
                    <span className="service-row-arrow" aria-hidden="true">
                      <Icon name="arrow" size={22} />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <ProductSection title="Atölyeden modeller" text="Hazır fikirlerden başlayın; ölçü, renk ve dikiş aracınıza göre netleşir." products={products} />

        {/* ARAÇ / BÖLGE / REHBER */}
        <section className="section section--tight" aria-labelledby="hub-title">
          <div className="container">
            <header className="section-head" data-reveal>
              <p className="eyebrow">Aracınıza göre</p>
              <h2 id="hub-title">Aracınız, ilçeniz, sorunuz.</h2>
            </header>
            <div className="related-grid" data-reveal="stagger">
              {HUBS.map((item) => (
                <Link key={item.href} className="related-card" href={item.href}>
                  <strong>{item.title}</strong>
                  <span>{item.text}</span>
                  <span className="link-arrow">
                    {item.cta} <Icon name="arrow" size={16} />
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* MALZEME VE RENK */}
        <section id="malzeme" className="section section-alt">
          <div className="container">
            <header className="section-head section-head--row" data-reveal>
              <div>
                <p className="eyebrow">{settings.fabricsEyebrow}</p>
                <h2>{settings.fabricsTitle}</h2>
              </div>
              <p>{settings.fabricsText}</p>
            </header>
            <MaterialPicker settings={settings} onChoose={applyChoice} />
          </div>
        </section>

        {/* NEDEN AKC */}
        <section className="section">
          <div className="container split">
            <figure className="split-media" data-reveal>
              {isOptimizable(showcaseImage) ? (
                <Image src={showcaseImage} alt="Oto koltuk kılıfında kontrast dikiş detayı" width={1400} height={933} loading="lazy" sizes="(max-width: 980px) 100vw, 50vw" />
              ) : (
                <img src={showcaseImage} alt="Oto koltuk kılıfında kontrast dikiş detayı" loading="lazy" width={1400} height={933} />
              )}
            </figure>
            <div className="split-copy" data-reveal>
              <p className="eyebrow">{settings.materialEyebrow}</p>
              <h2>{settings.materialTitle}</h2>
              <p>{settings.materialText}</p>
              <ul className="check-list">
                {advantages.map((item) => (
                  <li key={item}>
                    <Icon name="check" size={18} />
                    {item}
                  </li>
                ))}
              </ul>
              <Link className="btn btn-outline" href="/urunler">
                Ürünleri inceleyin <Icon name="arrow" size={18} />
              </Link>
            </div>
          </div>
        </section>

        {/* SÜREÇ */}
        <section id="surec" className="section section-alt">
          <div className="container">
            <header className="section-head" data-reveal>
              <p className="eyebrow">{settings.processEyebrow}</p>
              <h2>{settings.processTitle}</h2>
              <p>{settings.processText}</p>
            </header>

            <ol className="steps" data-reveal="stagger">
              {processSteps.map((step) => (
                <li key={step}>
                  <p>{step}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* GALERİ */}
        <section id="galeri" className="section">
          <div className="container">
            <header className="section-head section-head--row" data-reveal>
              <div>
                <p className="eyebrow">{settings.galleryEyebrow}</p>
                <h2>{settings.galleryTitle}</h2>
              </div>
              <p>{settings.galleryText}</p>
            </header>
            <GalleryLightbox items={gallery} />
          </div>
        </section>

        {/* GÜVENCE */}
        <section id="kurumsal" className="section section-leather">
          <div className="container assurance">
            <div className="assurance-copy" data-reveal>
              <p className="eyebrow eyebrow--light">{settings.corporateEyebrow}</p>
              <h2>{settings.corporateTitle}</h2>
              <p>{settings.corporateText}</p>
              <a className="btn btn-light" href={contact.whatsappHref()} target="_blank" rel="noreferrer">
                Araç bilgisi gönderin <Icon name="arrow" size={18} />
              </a>
            </div>
            <dl className="assurance-list" data-reveal="stagger">
              {PROMISES.map((item) => (
                <div key={item.title}>
                  <dt>{item.title}</dt>
                  <dd>{item.text}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <Reviews settings={settings} />

        {/* SSS */}
        <section id="sss" className="section">
          <div className="container faq-layout">
            <header className="section-head" data-reveal>
              <p className="eyebrow">{settings.faqEyebrow}</p>
              <h2>{settings.faqTitle}</h2>
              <p>{settings.faqText}</p>
              <a className="link-arrow" href={contact.phoneHref}>
                <Icon name="phone" size={16} /> {contact.phoneDisplay}
              </a>
            </header>

            <div className="faq-list" data-reveal="stagger">
              {faqs.map((item) => (
                <details key={item.q}>
                  <summary>
                    {item.q}
                    <Icon name="plus" size={18} />
                  </summary>
                  <p>{item.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* İLETİŞİM */}
        <section id="iletisim" className="section section-alt">
          <div className="container contact-layout">
            <div className="contact-info">
              <p className="eyebrow">{settings.contactEyebrow}</p>
              <h2>{settings.contactTitle}</h2>
              <p>{settings.contactText}</p>

              <ul className="contact-list">
                <li>
                  <Icon name="phone" size={20} />
                  <div>
                    <span>Telefon</span>
                    <a href={contact.phoneHref}>{contact.phoneDisplay}</a>
                  </div>
                </li>
                <li>
                  <Icon name="whatsapp" size={20} />
                  <div>
                    <span>WhatsApp</span>
                    <a href={contact.whatsappHref()} target="_blank" rel="noreferrer">
                      Mesaj gönderin
                    </a>
                  </div>
                </li>
                <li>
                  <Icon name="mail" size={20} />
                  <div>
                    <span>E-posta</span>
                    <a href={contact.emailHref}>{contact.email}</a>
                  </div>
                </li>
                <li>
                  <Icon name="clock" size={20} />
                  <div>
                    <span>Çalışma saatleri</span>
                    <p>{contact.workingHours}</p>
                  </div>
                </li>
              </ul>

              <div className="map-card">
                <iframe
                  title={`${settings.businessName} konumu (Google Haritalar)`}
                  src={contact.mapEmbedUrl}
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  allowFullScreen
                />
                <div className="map-card-foot">
                  <p>
                    <Icon name="pin" size={18} />
                    {contact.address}
                  </p>
                  <a className="btn btn-outline btn-sm" href={contact.directionsUrl} target="_blank" rel="noreferrer">
                    <Icon name="route" size={16} /> Yol tarifi
                  </a>
                </div>
              </div>
            </div>

            <div className="card">
              <LeadForm form={form} setForm={setForm} />
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </>
  );
}
