import { Suspense } from "react";
import { Fraunces, Inter } from "next/font/google";
import "./globals.css";
import AnalyticsTracker from "@/components/AnalyticsTracker";
import AnalyticsScripts from "@/components/AnalyticsScripts";
import CookieConsent from "@/components/CookieConsent";
import ThemeProvider from "@/components/ThemeProvider";
import RevealOnScroll from "@/components/RevealOnScroll";
import ControlGate from "@/components/dromocob-control/control-gate";
import { OG_IMAGE, SITE_URL } from "@/lib/seo";
import { getSiteSettingsServer } from "@/lib/site-settings-server";

const inter = Inter({
  subsets: ["latin", "latin-ext"],
  display: "swap",
  variable: "--font-sans",
});

// Başlık yazı tipi: Türkçe karakterler için latin-ext; optik boyut ekseniyle büyük başlıkta zarif.
const fraunces = Fraunces({
  subsets: ["latin", "latin-ext"],
  display: "swap",
  axes: ["opsz"],
  variable: "--font-fraunces",
});

const BASE_METADATA = {
  metadataBase: new URL(SITE_URL),

  title: {
    default: "Konya Oto Kılıf | Araca Özel Koltuk Kılıfı ve Döşeme – AKC",
    template: "%s | AKC Oto Kılıf",
  },

  description:
    "Konya Karatay'da araca özel oto koltuk kılıfı, koltuk döşeme ve atölyede montaj. Binek, SUV, taksi ve ticari araçlar için WhatsApp'tan hızlı teklif alın.",

  category: "automotive",


  openGraph: {
    title: "Konya Oto Kılıf | Araca Özel Koltuk Kılıfı – AKC Oto Kılıf",
    description:
      "Konya Karatay'da araca özel oto koltuk kılıfı, koltuk döşeme ve atölyede profesyonel montaj.",
    siteName: "AKC Oto Kılıf",
    locale: "tr_TR",
    type: "website",
    images: [OG_IMAGE],
  },

  twitter: {
    card: "summary_large_image",
    title: "Konya Oto Kılıf | Araca Özel Koltuk Kılıfı – AKC Oto Kılıf",
    description: "Konya Karatay'da araca özel oto koltuk kılıfı, koltuk döşeme ve profesyonel montaj.",
  },

  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },

  icons: {
    icon: "/icon.png",
    shortcut: "/icon.png",
    apple: "/apple-icon.png",
  },

  manifest: "/manifest.webmanifest",
};

/**
 * Search Console HTML etiketi doğrulaması: önce App Hosting env
 * NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION, yoksa admin › Analitik'teki "Search Console doğrulama kodu"
 * (settings/site.googleSiteVerification). Etiket sunucu HTML'inde olur; Google JS çalıştırmadan görür.
 */
function verificationCode(value) {
  const text = String(value || "").trim();
  // Tüm meta etiketi yapıştırıldıysa yalnız content değerini al.
  const match = text.match(/content=["']([^"']+)["']/i);
  return (match ? match[1] : text).trim();
}

export async function generateMetadata() {
  let google = verificationCode(process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION);
  if (!google) {
    const { raw } = await getSiteSettingsServer();
    google = verificationCode(raw?.googleSiteVerification);
  }
  return google ? { ...BASE_METADATA, verification: { google } } : BASE_METADATA;
}

export const viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#14110f",
};

export default function RootLayout({ children }) {
  const pageContent = process.env.DROMOCOB_CONTROL_ENABLED === "true"
    ? <ControlGate>{children}</ControlGate>
    : children;

  return (
    <html lang="tr" className={`${inter.variable} ${fraunces.variable}`} data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <script
          id="akc-consent-default"
          dangerouslySetInnerHTML={{ __html: `
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            window.gtag = window.gtag || gtag;
            gtag('consent', 'default', {
              analytics_storage: 'denied', ad_storage: 'denied',
              ad_user_data: 'denied', ad_personalization: 'denied',
              wait_for_update: 500
            });
            try {
              if (localStorage.getItem('akc-analytics-consent') === 'granted') {
                gtag('consent', 'update', { analytics_storage: 'granted' });
              }
            } catch (_) {}
          ` }}
        />
      </head>
      <body suppressHydrationWarning>
        <ThemeProvider />
        <RevealOnScroll />

        <Suspense fallback={null}>
          <AnalyticsScripts />
          <AnalyticsTracker />
        </Suspense>

        {pageContent}
        <CookieConsent />
      </body>
    </html>
  );
}
