/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    // Panelden yüklenen hero/vitrin görselleri Firebase Storage'da.
    remotePatterns: [{ protocol: "https", hostname: "firebasestorage.googleapis.com", pathname: "/v0/b/**" }],
  },
  // Güvenlik başlıkları (Tarkan/NOA deseni). HSTS yalnız ana alan adı (www şu an http park sayfası), preload yok.
  // Çerçeveleme yalnız kendi kökende: /__/auth yardımcısı kendi alan adımızdan iframe'de açılabilir → DENY değil.
  // Kamera/mikrofon/konum sitede kullanılmıyor → kapalı. Tam CSP bilerek yok (GTM/GA/harita gömmeleri).
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Strict-Transport-Security", value: "max-age=31536000" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
  async rewrites() {
    return [
      // Firebase Auth yardımcısını kendi alan adımızdan sun (Google girişi yönlendirme akışı için).
      // NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=akcotokilif.com yapıldığında kullanılır.
      {
        source: "/__/auth/:path*",
        destination: "https://akc-oto-kilif.firebaseapp.com/__/auth/:path*",
      },
    ];
  },
};

export default nextConfig;
