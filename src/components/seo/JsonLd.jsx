import { safeJsonLd } from "@/lib/seo";

/** @graph biçiminde JSON-LD basar (sunucu bileşeni). */
export default function JsonLd({ graph }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: safeJsonLd({ "@context": "https://schema.org", "@graph": graph }) }}
    />
  );
}
