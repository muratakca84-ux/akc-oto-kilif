export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://akcotokilif.com").replace(/\/$/, "");

/**
 * Paylaşım görseli (src/app/opengraph-image.jsx, 1200×630). Sayfa metadata'sında kendi openGraph nesnesi olan
 * her sayfa üst düzeyin görselini EZER (Next openGraph'ı derin birleştirmez) → og:image boş kalıyordu; o sayfalar bunu verir.
 */
export const OG_IMAGE = { url: "/opengraph-image", width: 1200, height: 630, alt: "AKC Oto Kılıf - Aracınıza özel oto kılıf ve koltuk döşeme" };

export const BUSINESS = {
  name: "AKC Oto Kılıf",
  phone: "+90 501 586 42 84",
  whatsapp: "905015864284",
  address: "Hacıveyiszade, Fetih Cd. No:145 D:B, 42030 Karatay/Konya",
  locality: "Karatay",
  region: "Konya",
  postalCode: "42030",
};

export const SERVICE_PAGES = [
  {
    slug: "konya-oto-kilif",
    title: "Konya Oto Kılıf",
    seoTitle: "Konya Oto Kılıf | Araca Özel Dikim ve Montaj",
    description: "Konya'da araca özel oto kılıf, model uyumlu ölçü, premium malzeme ve profesyonel montaj. AKC Oto Kılıf'tan hızlı teklif alın.",
    eyebrow: "Konya'da araca özel uygulama",
    heading: "Konya oto kılıf uygulamasında ölçülü dikim ve temiz montaj",
    intro: "AKC Oto Kılıf, aracın marka, model, yıl ve koltuk yapısını değerlendirerek Konya'da araca özel kılıf çözümleri hazırlar. Amaç yalnızca koltuğu korumak değil; koltuğa oturan, düzenli ve aracın iç mekânıyla bütünleşen bir sonuç üretmektir.",
    benefits: ["Marka ve modele göre uyum kontrolü", "Renk, dikiş ve malzeme seçeneği", "Karatay'da profesyonel montaj", "Binek, SUV ve ticari araç çözümleri"],
    image: "/images/hero-premium-seat-covers.jpg",
    faqs: [
      { q: "Konya'da oto kılıf için atölyeye gelmem gerekiyor mu?", a: "Teklif aşaması için gelmeniz gerekmez; marka, model, yıl ve koltuk fotoğraflarını WhatsApp'tan göndermeniz yeterlidir. Montaj, Karatay'daki atölyemizde randevuyla yapılır." },
      { q: "Selçuklu veya Meram'dan geliyorum, randevu nasıl alınır?", a: "Telefonla ya da WhatsApp'tan yazmanız yeterli. Uygun gün ve saat, araç ve seçilen malzemeye göre birlikte belirlenir; atölye adresi ve yol tarifi bağlantısı paylaşılır." },
      { q: "Oto kılıf fiyatı neye göre belirleniyor?", a: "Fiyat; aracın koltuk yapısına, kaplanacak koltuk sayısına, seçilen malzemeye ve dikiş detaylarına göre değişir. Bu yüzden sabit liste yerine aracınıza özel teklif veriyoruz." },
    ],
  },
  {
    slug: "araca-ozel-oto-kilif",
    title: "Araca Özel Oto Kılıf",
    seoTitle: "Araca Özel Oto Kılıf | Model Uyumlu Üretim",
    description: "Aracınızın koltuk yapısına göre özel dikim oto kılıf seçenekleri. Malzeme seçimi, ölçülü üretim ve Konya'da profesyonel montaj.",
    eyebrow: "Model uyumlu üretim",
    heading: "Araca özel oto kılıf ile fabrika çıkışına yakın görünüm",
    intro: "Universal ürünlerde görülen potluk ve kayma sorunlarını azaltmak için koltuk formu, başlıklar, kolçaklar ve kullanım detayları uygulama öncesinde kontrol edilir. Seçilen tasarım aracın iç rengine ve kullanım yoğunluğuna göre planlanır.",
    benefits: ["Koltuk formuna uygun ölçülendirme", "Başlık ve kolçak detaylarının kontrolü", "Yoğun kullanıma uygun yüzey seçenekleri", "Düzenli dikiş ve gergin görünüm"],
    image: "/images/seat-stitch-detail.jpg",
    faqs: [
      { q: "Araca özel kılıf ile hazır (universal) kılıf arasındaki fark nedir?", a: "Hazır kılıflar birçok araca uysun diye bol kesilir; bu da kayma ve potluk yapabilir. Araca özel kılıf, koltuğun formu, başlıkları ve varsa kolçak gibi detayları dikkate alınarak hazırlandığı için daha düzgün oturur." },
      { q: "Yan hava yastıklı koltuklara araca özel kılıf uygulanabilir mi?", a: "Evet. Koltuğun güvenlik yapısı dikkate alınır ve hava yastığının açılmasını engellemeyecek şekilde uygulama yapılır. Aracınızın kullanım kılavuzundaki uyarılar her zaman esas alınmalıdır." },
      { q: "Aynı modelin farklı yıllarında aynı kılıf olur mu?", a: "Her zaman olmaz. Model yılı ve donanım paketine göre koltuk formu, başlık veya arka koltuk düzeni değişebilir; bu nedenle teklif isterken yıl ve versiyon bilgisini paylaşmanızı istiyoruz." },
    ],
  },
  {
    slug: "oto-koltuk-doseme",
    title: "Oto Koltuk Döşeme",
    seoTitle: "Konya Oto Koltuk Döşeme ve Yenileme",
    description: "Konya oto koltuk döşeme, yıpranmış koltuk yenileme ve araç içi döşeme çözümleri. Uygun malzeme ve temiz işçilik için bilgi alın.",
    eyebrow: "Araç içi yenileme",
    heading: "Oto koltuk döşeme ve yıpranmış yüzey yenileme",
    intro: "Yıpranma, çatlama veya görünüm değişikliği ihtiyacında koltukların mevcut durumu incelenir. Kullanım biçimine uygun malzeme, renk ve dikiş kombinasyonu belirlenerek araç iç mekânında dengeli bir yenileme hedeflenir.",
    benefits: ["Mevcut döşeme durumunun incelenmesi", "Deri ve kumaş alternatifleri", "Renk ve dikiş kombinasyonu", "Binek ve ticari araç uygulamaları"],
    image: "/images/suv-seat-cover-installation.jpg",
    faqs: [
      { q: "Koltuk döşeme ile kılıf arasında nasıl karar veririm?", a: "Koltuğun süngeri ve iskeleti sağlamsa ve yüzey korunmak isteniyorsa kılıf çoğu zaman yeterlidir. Kaplama yırtılmış, çökmüş ya da tamamen yenilenmesi gerekiyorsa döşeme seçeneği değerlendirilir; karar koltuğun durumuna bakılarak verilir." },
      { q: "Döşeme için koltuğun fotoğrafı yeterli mi?", a: "İlk değerlendirme için yıpranan bölgelerin yakın ve genel fotoğrafları yeterlidir. Kesin kapsam ve fiyat, gerekirse koltuk atölyede görüldükten sonra netleşir." },
      { q: "Döşemede hangi malzemeler kullanılabilir?", a: "Deri görünümlü malzeme, kumaş ve bunların kombinleri en sık tercih edilen seçeneklerdir. Kullanım yoğunluğu, bakım alışkanlığı ve iç mekân rengi birlikte değerlendirilerek öneri yapılır." },
    ],
  },
  {
    slug: "ticari-arac-koltuk-kilifi",
    title: "Ticari Araç Koltuk Kılıfı",
    seoTitle: "Ticari Araç Koltuk Kılıfı | Konya",
    description: "Taksi, servis, hafif ticari ve filo araçları için dayanıklı koltuk kılıfı. Konya'da ölçülü üretim ve profesyonel montaj.",
    eyebrow: "Yoğun kullanıma dayanıklı",
    heading: "Ticari araç ve filo için dayanıklı koltuk kılıfı",
    intro: "Taksi, servis, hafif ticari ve filo araçlarında kolay bakım, dayanıklılık ve araçlar arasında tutarlı görünüm önceliklidir. Araç adedi ve kullanım planına göre malzeme ve uygulama süreci netleştirilir.",
    benefits: ["Yoğun kullanıma uygun malzeme", "Kolay temizlenebilir yüzey seçimi", "Filo araçlarında tutarlı tasarım", "Planlı üretim ve montaj süreci"],
    image: "/images/suv-seat-cover-installation.jpg",
    faqs: [
      { q: "Taksi için en dayanıklı koltuk kılıfı hangisi?", a: "Gün boyu inip binme olan taksilerde sürtünmeye dayanıklı filo kumaşı ya da silinerek temizlenen deri görünümlü malzeme öne çıkar. Seçim, yolcu profiline ve temizlik alışkanlığınıza göre yapılır." },
      { q: "Servis minibüsündeki tüm koltuklar yapılabilir mi?", a: "Evet, sıra koltuklar dahil uygulama planlanabilir. Koltuk sayısı ve düzeni araca göre değiştiği için koltukların fotoğrafını ve araç bilgisini göndermeniz gerekir." },
      { q: "Birden fazla filo aracı için toplu çalışma yapıyor musunuz?", a: "Evet. Araç adedi, modeller ve kullanım planı paylaşıldığında malzeme, renk ve montaj takvimi araçlar arasında tutarlı olacak şekilde planlanır." },
    ],
  },
];

// Yeni SEO içeriğinin (araç, ilçe, rehber) son güncelleme tarihi.
export const CONTENT_UPDATED = "2026-12-08";

export const BUSINESS_ID = `${SITE_URL}/#business`;

/** Hizmet verilen merkez ilçeler (yapısal veride areaServed). */
export const SERVED_AREAS = ["Konya", "Karatay", "Selçuklu", "Meram"];

export function whatsappLink(text = "Merhaba AKC Oto Kılıf, aracım için teklif almak istiyorum.") {
  return `https://wa.me/${BUSINESS.whatsapp}?text=${encodeURIComponent(text)}`;
}

export const PHONE_HREF = `tel:+${BUSINESS.phone.replace(/\D/g, "")}`;

/** [{ name, path }] → BreadcrumbList (ilk öğe ana sayfa). */
export function breadcrumbJsonLd(items) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path || "/"),
    })),
  };
}

/** Ürün listesi → ItemList (ürün yoksa boş). */
export function itemListJsonLd(products) {
  if (!products.length) return [];
  return [
    {
      "@type": "ItemList",
      numberOfItems: products.length,
      itemListElement: products.slice(0, 50).map((product, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: product.title,
        url: absoluteUrl(`/urunler/${encodeURIComponent(product.id)}`),
      })),
    },
  ];
}

/** Yalnız sayfada görünen SSS için FAQPage. */
export function faqJsonLd(faqs, url) {
  return {
    "@type": "FAQPage",
    ...(url ? { "@id": `${url}#sss` } : {}),
    mainEntity: faqs.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: { "@type": "Answer", text: stripLinks(item.a) },
    })),
  };
}

/** [metin](/yol) sözdizimini düz metne çevirir. */
export function stripLinks(text = "") {
  return String(text).replace(/\[([^\]]+)\]\((\/[^)\s]*)\)/g, "$1");
}

/**
 * Açıklaması çok kısa ya da adı "Ürün1" gibi deneme olan ürün sayfaları ince içeriktir:
 * noindex verilir ve site haritasına girmez (sayfa ziyaretçiye açık kalır).
 */
export function isThinProduct(product = {}) {
  const title = String(product.title || "").trim();
  const description = String(product.description || "").trim();
  return description.length < 40 || /^(ürün|urun|deneme|test)\s*\d*$/i.test(title);
}

export function absoluteUrl(path = "") {
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

export function safeJsonLd(value) {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}
