// IndexNow (Bing, Yandex vb.) anahtar doğrulama dosyası: https://akcotokilif.com/b31dee41c4daeafc56f4f6c210cc5b63.txt
// App Hosting public/ kökündeki dosyaları yayınlamayabildiği için route handler ile verilir.
// Anahtar tools/indexnow.mjs içindeki INDEXNOW_KEY ile aynı olmalı.
export const dynamic = "force-static";

export function GET() {
  return new Response("b31dee41c4daeafc56f4f6c210cc5b63", {
    headers: { "content-type": "text/plain; charset=utf-8" },
  });
}
