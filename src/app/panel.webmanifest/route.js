// Panelin ana ekran uygulaması. Sitenin kendi manifest'inden ayrıdır; ikisi yan yana kurulabilir.
export const dynamic = "force-static";

const icon = (src, sizes, purpose) => ({ src: `/images/panel/${src}`, sizes, type: "image/png", purpose });
const shortcut = (name, hash) => ({ name, url: `/admin#${hash}`, icons: [icon("simge-192.png", "192x192", "any")] });

export function GET() {
  return Response.json(
    {
      id: "/admin",
      name: "AKC Yönetim Paneli",
      short_name: "AKC Panel",
      description: "AKC Oto Kılıf talepleri, randevuları, ürünleri ve site ayarları.",
      lang: "tr",
      dir: "ltr",
      start_url: "/admin",
      // Giriş sayfası /login'de; dar kapsam girişte tarayıcı çubuğu gösterirdi.
      scope: "/",
      display: "standalone",
      background_color: "#0b1626",
      theme_color: "#ffffff",
      categories: ["business", "productivity"],
      icons: [
        icon("simge-192.png", "192x192", "any"),
        icon("simge-512.png", "512x512", "any"),
        icon("simge-maske-512.png", "512x512", "maskable"),
      ],
      shortcuts: [shortcut("Talepler", "leads"), shortcut("Canlı ekran", "canli"), shortcut("Ürünler", "products"), shortcut("Toplu yükleme", "bulk")],
    },
    { headers: { "Content-Type": "application/manifest+json", "Cache-Control": "public, max-age=3600" } }
  );
}
