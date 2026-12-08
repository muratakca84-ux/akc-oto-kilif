import { absoluteUrl, BUSINESS_ID, SERVED_AREAS, SERVICE_PAGES, SITE_URL } from "@/lib/seo";
import JsonLd from "@/components/seo/JsonLd";
import { getContact, onlyDigits, SITE_FALLBACK } from "@/lib/site-config";

function toAbsolute(url) {
  if (!url) return "";
  return /^https?:\/\//i.test(url) ? url : absoluteUrl(url);
}

const DAYS = {
  pazartesi: "Monday",
  salı: "Tuesday",
  çarşamba: "Wednesday",
  perşembe: "Thursday",
  cuma: "Friday",
  cumartesi: "Saturday",
  pazar: "Sunday",
};
const ORDER = Object.keys(DAYS);

/**
 * "Pazartesi – Cumartesi · 09:00 – 19:00" gibi net bir çalışma saati metninden
 * openingHoursSpecification üretir. Metin gün aralığı ve saat içermiyorsa hiçbir şey üretmez
 * (uydurma saat yazılmaz; panelde ya da Google İşletme Profili'nde gerçek saat girilmeli).
 */
export function parseOpeningHours(text = "") {
  const value = String(text).toLocaleLowerCase("tr-TR");
  const time = value.match(/(\d{1,2})[:.](\d{2})\s*[–-]\s*(\d{1,2})[:.](\d{2})/);
  const days = value.match(/(pazartesi|salı|çarşamba|perşembe|cuma|cumartesi|pazar)\s*[–-]\s*(pazartesi|salı|çarşamba|perşembe|cumartesi|cuma|pazar)/);
  if (!time || !days) return null;
  const start = ORDER.indexOf(days[1]);
  const end = ORDER.indexOf(days[2]);
  if (start < 0 || end < start) return null;
  const pad = (h, m) => `${h.padStart(2, "0")}:${m}`;
  return [
    {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: ORDER.slice(start, end + 1).map((day) => DAYS[day]),
      opens: pad(time[1], time[2]),
      closes: pad(time[3], time[4]),
    },
  ];
}

/** Ana sayfadaki işletme (AutomotiveBusiness) + WebSite + görünür SSS için FAQPage. */
export default function SeoStructuredData({ settings = SITE_FALLBACK, faqs = [] }) {
  const contact = getContact(settings);
  const businessName = settings.businessName || SITE_FALLBACK.businessName;
  const hours = parseOpeningHours(contact.workingHours);
  const services = SERVICE_PAGES.map((service) => ({
    "@type": "Service",
    "@id": `${absoluteUrl(`/hizmetler/${service.slug}`)}#service`,
    name: service.title,
    url: absoluteUrl(`/hizmetler/${service.slug}`),
    description: service.description,
  }));

  const graph = [
    {
      "@type": "AutomotiveBusiness",
      "@id": BUSINESS_ID,
      name: businessName,
      url: SITE_URL,
      telephone: `+${onlyDigits(contact.phoneDisplay)}`,
      email: contact.email,
      image: [absoluteUrl("/images/hero-premium-seat-covers.jpg"), absoluteUrl("/images/seat-stitch-detail.jpg")],
      logo: toAbsolute(settings.brandLogoUrl) || absoluteUrl("/images/akc-logo-square.png"),
      description:
        "Konya Karatay'da araca özel oto koltuk kılıfı, oto koltuk döşeme ve atölyede profesyonel montaj. Binek, SUV, taksi, servis ve ticari araçlar.",
      address: {
        "@type": "PostalAddress",
        streetAddress: "Hacıveyiszade Mah., Fetih Cd. No:145 D:B",
        addressLocality: "Karatay",
        addressRegion: "Konya",
        postalCode: "42030",
        addressCountry: "TR",
      },
      areaServed: SERVED_AREAS.map((name) => ({ "@type": name === "Konya" ? "City" : "AdministrativeArea", name })),
      hasMap: contact.mapsUrl,
      currenciesAccepted: "TRY",
      knowsAbout: ["Oto koltuk kılıfı", "Araca özel oto kılıf", "Oto koltuk döşeme", "Taksi koltuk kılıfı", "Ticari araç koltuk kılıfı"],
      ...(hours ? { openingHoursSpecification: hours } : {}),
      hasOfferCatalog: {
        "@type": "OfferCatalog",
        name: "Oto kılıf ve döşeme hizmetleri",
        itemListElement: services.map((service) => ({ "@type": "Offer", itemOffered: service })),
      },
      makesOffer: services.map((service) => ({ "@type": "Offer", itemOffered: { "@id": service["@id"] } })),
      ...(contact.instagram ? { sameAs: [contact.instagram] } : {}),
    },
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      url: SITE_URL,
      name: businessName,
      inLanguage: "tr-TR",
      publisher: { "@id": BUSINESS_ID },
    },
  ];

  if (faqs.length) {
    graph.push({
      "@type": "FAQPage",
      "@id": `${SITE_URL}/#sss`,
      mainEntity: faqs.map((item) => ({
        "@type": "Question",
        name: item.q,
        acceptedAnswer: { "@type": "Answer", text: item.a },
      })),
    });
  }

  return <JsonLd graph={graph} />;
}
