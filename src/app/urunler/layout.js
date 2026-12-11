import { OG_IMAGE } from "@/lib/seo";

export const metadata = {
  title: "Oto Kılıf ve Döşeme Ürünleri",
  description:
    "Araca özel oto kılıf, koltuk döşeme, deri ve kumaş seçeneklerini inceleyin; Konya'da profesyonel montaj için hızlı teklif alın.",
  alternates: { canonical: "/urunler" },
  openGraph: {
    title: "Oto Kılıf ve Döşeme Ürünleri | AKC Oto Kılıf",
    description:
      "Model uyumlu oto kılıf ve profesyonel araç içi döşeme çözümleri.",
    url: "/urunler",
    images: [OG_IMAGE],
  },
};

export default function ProductsLayout({ children }) {
  return children;
}
