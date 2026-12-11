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
import LinkGrid from "@/components/seo/LinkGrid";
import RichText from "@/components/seo/RichText";
import { modelByKey } from "@/lib/seo-content/araclar";
import { getGuide, GUIDES, GUIDES_PUBLISHED } from "@/lib/seo-content/rehber-index";
import { absoluteUrl, breadcrumbJsonLd, BUSINESS_ID, faqJsonLd, SERVICE_PAGES, stripLinks, OG_IMAGE } from "@/lib/seo";

export const dynamicParams = false;

export function generateStaticParams() {
  return GUIDES.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const guide = getGuide(slug);
  if (!guide) return {};
  const path = `/rehber/${guide.slug}`;
  return {
    title: guide.seoTitle,
    description: guide.description,
    alternates: { canonical: path },
    openGraph: {
      title: guide.seoTitle,
      description: guide.description,
      url: path,
      type: "article",
      publishedTime: GUIDES_PUBLISHED,
      modifiedTime: guide.updated || GUIDES_PUBLISHED,
      images: [OG_IMAGE],
    },
  };
}

function formatDate(iso) {
  return new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "long", year: "numeric" }).format(new Date(iso));
}

export default async function GuidePage({ params }) {
  const { slug } = await params;
  const guide = getGuide(slug);
  if (!guide) notFound();

  const path = `/rehber/${guide.slug}`;
  const url = absoluteUrl(path);
  const published = guide.published || GUIDES_PUBLISHED;
  const modified = guide.updated || published;
  const crumbs = [
    { name: "Ana Sayfa", path: "/" },
    { name: "Rehber", path: "/rehber" },
    { name: guide.title, path },
  ];

  const related = [
    ...(guide.related?.services || [])
      .map((serviceSlug) => SERVICE_PAGES.find((item) => item.slug === serviceSlug))
      .filter(Boolean)
      .map((service) => ({ href: `/hizmetler/${service.slug}`, title: service.title, text: service.description })),
    ...(guide.related?.vehicles || []).map(modelByKey).filter(Boolean).map((model) => ({
      href: `/arac/${model.brand}/${model.slug}`,
      title: `${model.fullName} koltuk kılıfı`,
      text: model.description,
    })),
    ...(guide.related?.guides || []).map(getGuide).filter(Boolean).map((item) => ({
      href: `/rehber/${item.slug}`,
      title: item.title,
      text: item.excerpt,
      cta: "Rehberi oku",
    })),
  ];

  const graph = [
    {
      "@type": "Article",
      "@id": `${url}#article`,
      headline: guide.title,
      description: guide.description,
      url,
      mainEntityOfPage: url,
      inLanguage: "tr-TR",
      datePublished: published,
      dateModified: modified,
      image: absoluteUrl("/opengraph-image"),
      author: { "@type": "Organization", "@id": BUSINESS_ID, name: "AKC Oto Kılıf", url: absoluteUrl("/") },
      publisher: { "@type": "Organization", "@id": BUSINESS_ID, name: "AKC Oto Kılıf", url: absoluteUrl("/") },
      articleSection: guide.sections.map((section) => section.heading),
      wordCount: [
        ...guide.sections.flatMap((section) => [section.heading, ...section.paragraphs, ...(section.list || [])]),
        ...(guide.faqs || []).flatMap((item) => [item.q, item.a]),
      ]
        .map(stripLinks)
        .join(" ")
        .split(/\s+/).length,
    },
    breadcrumbJsonLd(crumbs),
    ...(guide.faqs?.length ? [faqJsonLd(guide.faqs, url)] : []),
  ];

  return (
    <>
      <SiteHeader />
      <FloatingContactButtons />
      <JsonLd graph={graph} />

      <main>
        <section className="page-hero">
          <div className="container container--narrow">
            <Breadcrumbs items={crumbs} />
            <p className="eyebrow">Rehber · {guide.readMinutes} dk okuma</p>
            <h1>{guide.title}</h1>
            <p className="lead">{guide.excerpt}</p>
            <p className="muted">
              AKC Oto Kılıf · <time dateTime={modified}>{formatDate(modified)}</time>
            </p>
          </div>
        </section>

        <section className="section section--tight">
          <div className="container container--narrow">
            <nav className="toc" aria-label="İçindekiler">
              <strong>İçindekiler</strong>
              <ol>
                {guide.sections.map((section) => (
                  <li key={section.id}>
                    <a href={`#${section.id}`}>{section.heading}</a>
                  </li>
                ))}
                {guide.faqs?.length ? (
                  <li>
                    <a href="#sss">Sık sorulan sorular</a>
                  </li>
                ) : null}
              </ol>
            </nav>

            <article className="prose guide-body">
              {guide.sections.map((section) => (
                <section key={section.id} id={section.id}>
                  <h2>{section.heading}</h2>
                  {section.paragraphs.map((paragraph) => (
                    <p key={paragraph.slice(0, 48)}>
                      <RichText text={paragraph} />
                    </p>
                  ))}
                  {section.list?.length ? (
                    <ul>
                      {section.list.map((item) => (
                        <li key={item}>
                          <RichText text={item} />
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </section>
              ))}
              <p className="muted">
                Aracınıza özel değerlendirme için <Link href="/#iletisim">teklif formunu</Link> doldurabilir ya da{" "}
                <Link href="/araclar">aracınızın sayfasına</Link> göz atabilirsiniz.
              </p>
            </article>
          </div>
        </section>

        <FaqSection title="Bu konuda sık sorulanlar" faqs={guide.faqs || []} alt />

        <CtaBand />

        <LinkGrid eyebrow="İlgili sayfalar" title="Devamını okuyun" items={related.slice(0, 6)} />
      </main>

      <SiteFooter />
    </>
  );
}
