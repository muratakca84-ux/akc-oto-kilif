import Link from "next/link";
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
import { productsForModel } from "@/lib/product-match";
import { listPublicProducts } from "@/lib/products";
import LinkGrid from "@/components/seo/LinkGrid";
import { getBrand, getModel, MODELS, modelsOf, VEHICLE_TYPE_LABELS } from "@/lib/seo-content/araclar";
import {
  absoluteUrl,
  breadcrumbJsonLd,
  BUSINESS,
  BUSINESS_ID,
  faqJsonLd,
  isThinProduct,
  itemListJsonLd,
  PHONE_HREF,
  SERVED_AREAS,
  whatsappLink,
  OG_IMAGE,
} from "@/lib/seo";

// Panelde eklenen ürünler 5 dakikada bir sayfaya yansır.
export const revalidate = 300;
export const dynamicParams = false;

export function generateStaticParams() {
  return MODELS.map((model) => ({ marka: model.brand, model: model.slug }));
}

export async function generateMetadata({ params }) {
  const { marka, model: modelSlug } = await params;
  const model = getModel(marka, modelSlug);
  if (!model) return {};
  const path = `/arac/${model.brand}/${model.slug}`;
  return {
    title: { absolute: model.seoTitle },
    description: model.description,
    alternates: { canonical: path },
    openGraph: { title: model.seoTitle, description: model.description, url: path, type: "website", images: [OG_IMAGE] },
  };
}

const STEPS = [
  ["Fotoğraf ve bilgi", "Model yılı, versiyon ve koltuk fotoğrafları WhatsApp'tan alınır."],
  ["Malzeme ve renk", "Kullanımınıza uygun yüzey, renk ve dikiş birlikte seçilir."],
  ["Net teklif", "Kapsam, fiyat ve randevu işe başlamadan paylaşılır."],
  ["Atölyede montaj", "Kılıf, Karatay'daki atölyede koltuğa oturtularak takılır."],
];

function serviceFor(model) {
  if (model.vehicleType === "hafif-ticari" || model.vehicleType === "ticari") {
    return { href: "/hizmetler/ticari-arac-koltuk-kilifi", title: "Ticari araç koltuk kılıfı" };
  }
  return { href: "/hizmetler/araca-ozel-oto-kilif", title: "Araca özel oto kılıf" };
}

export default async function ModelPage({ params }) {
  const { marka, model: modelSlug } = await params;
  const model = getModel(marka, modelSlug);
  const brand = getBrand(marka);
  if (!model || !brand) notFound();

  const path = `/arac/${model.brand}/${model.slug}`;
  const url = absoluteUrl(path);
  const message = `Merhaba AKC Oto Kılıf, ${model.fullName} için koltuk kılıfı teklifi almak istiyorum. Model yılı: `;
  const crumbs = [
    { name: "Ana Sayfa", path: "/" },
    { name: "Araçlar", path: "/araclar" },
    { name: brand.name, path: `/arac/${brand.slug}` },
    { name: model.name, path },
  ];
  const products = productsForModel(await listPublicProducts(), model).filter((item) => !isThinProduct(item)).slice(0, 6);
  const service = serviceFor(model);
  const siblings = modelsOf(brand.slug).filter((item) => item.slug !== model.slug);

  const related = [
    ...siblings.map((item) => ({
      href: `/arac/${item.brand}/${item.slug}`,
      title: `${item.fullName} koltuk kılıfı`,
      text: item.description,
    })),
    { href: service.href, title: service.title, text: "Hizmetin kapsamı, malzemeler ve çalışma süreci." },
    {
      href: "/rehber/deri-suni-deri-kumas-koltuk-kilifi-karsilastirma",
      title: "Deri, suni deri ve kumaş karşılaştırması",
      text: "Hangi yüzey hangi kullanım için daha mantıklı?",
    },
  ].slice(0, 6);

  const graph = [
    {
      "@type": "Service",
      "@id": `${url}#service`,
      name: `${model.fullName} koltuk kılıfı`,
      serviceType: "Araca özel oto koltuk kılıfı",
      description: model.description,
      url,
      provider: { "@id": BUSINESS_ID },
      areaServed: SERVED_AREAS.map((name) => ({ "@type": name === "Konya" ? "City" : "AdministrativeArea", name })),
    },
    breadcrumbJsonLd(crumbs),
    faqJsonLd(model.faqs, url),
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
            <p className="eyebrow">
              {brand.name} · {VEHICLE_TYPE_LABELS[model.vehicleType] || "Binek"} · {model.bodyTypes}
            </p>
            <h1>{model.fullName} koltuk kılıfı</h1>
            <p className="lead">{model.intro}</p>
            <div className="actions">
              <a className="btn btn-primary btn-lg" href={whatsappLink(message)} target="_blank" rel="noreferrer">
                <Icon name="whatsapp" size={18} /> Bu araç için teklif al
              </a>
              <a className="btn btn-outline btn-lg" href={PHONE_HREF}>
                <Icon name="phone" size={18} /> {BUSINESS.phone}
              </a>
            </div>
          </div>
        </section>

        <ProductSection title={`${model.fullName} için modeller`} text="Fotoğrafını beğendiğiniz modeli seçin; ölçü ve renk aracınıza göre netleşir." products={products.map(listItem)} />

        <section className="section">
          <div className="container split split--text">
            <div className="split-copy">
              <p className="eyebrow">Kullanım</p>
              <h2>{model.name} sahipleri kılıftan ne bekliyor?</h2>
              <p>{model.usage}</p>
            </div>
            <div>
              <h3 className="list-title">Koltuk yapısında dikkat ettiklerimiz</h3>
              <ul className="check-list check-list--boxed">
                {model.seatNotes.map((note) => (
                  <li key={note}>
                    <Icon name="check" size={18} />
                    {note}
                  </li>
                ))}
                <li>
                  <Icon name="shield" size={18} />
                  <span>
                    Yan hava yastığı bulunan koltuklarda açılma bölgesi kapatılmaz.{" "}
                    <Link href="/rehber/airbagli-koltuga-kilif-takilir-mi">Airbag&apos;li koltukta kılıf</Link> rehberine
                    göz atın.
                  </span>
                </li>
              </ul>
            </div>
          </div>
        </section>

        <section className="section section-alt">
          <div className="container split split--text">
            <div className="split-copy">
              <p className="eyebrow">Malzeme önerisi</p>
              <h2>{model.name} için hangi malzeme ve renk?</h2>
              <p>{model.materials}</p>
              <p>
                <Link className="link-arrow" href="/#malzeme">
                  Malzeme ve renk seçeneklerini görün <Icon name="arrow" size={16} />
                </Link>
              </p>
            </div>
            <div className="split-copy">
              <p className="eyebrow">Teklif isterken</p>
              <h2>Hangi bilgileri göndermelisiniz?</h2>
              <p>{model.tips}</p>
              <p className="muted">
                Fiyat; koltuk yapısına, kaplanacak koltuk sayısına ve seçilen malzemeye göre değişir. Sabit liste yerine
                aracınıza özel teklif veriyoruz.
              </p>
            </div>
          </div>
        </section>

        <section className="section">
          <div className="container">
            <header className="section-head">
              <p className="eyebrow">Çalışma süreci</p>
              <h2>{model.fullName} için bilgiden montaja.</h2>
            </header>
            <ol className="steps">
              {STEPS.map(([title, text]) => (
                <li key={title}>
                  <h3>{title}</h3>
                  <p>{text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <FaqSection title={`${model.fullName} koltuk kılıfı hakkında`} faqs={model.faqs} alt />

        <CtaBand
          title={`${model.fullName} için fiyat alın.`}
          message={message}
          button="Bu araç için teklif al"
        />

        <LinkGrid eyebrow={`${brand.name} ve ilgili sayfalar`} title="Bunlar da işinize yarayabilir" items={related} />
      </main>

      <SiteFooter />
    </>
  );
}
