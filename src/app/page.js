import HomeClient from "@/components/home/HomeClient";
import SeoStructuredData from "@/components/SeoStructuredData";
import { getSiteSettingsServer } from "@/lib/site-settings-server";
import { SITE_FALLBACK } from "@/lib/site-config";

// Panel ayarları 5 dakikada bir sunucuda tazelenir; tarayıcı yine canlı dinler.
export const revalidate = 300;

const TITLE = "Konya Oto Kılıf | Araca Özel Koltuk Kılıfı ve Döşeme – AKC";
const DESCRIPTION =
  "Konya Karatay'da araca özel oto koltuk kılıfı, koltuk döşeme ve atölyede montaj. Binek, SUV, taksi ve ticari araçlar için WhatsApp'tan hızlı teklif alın.";

export const metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: "/" },
  openGraph: { title: TITLE, description: DESCRIPTION, url: "/", type: "website" },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
};

export default async function Home() {
  const { settings } = await getSiteSettingsServer();
  const faqs = (Array.isArray(settings.faqs) && settings.faqs.length ? settings.faqs : SITE_FALLBACK.faqs).filter(
    (item) => item?.q && item?.a
  );

  return (
    <>
      <SeoStructuredData settings={settings} faqs={faqs} />
      <HomeClient initialSettings={settings} faqs={faqs} />
    </>
  );
}
