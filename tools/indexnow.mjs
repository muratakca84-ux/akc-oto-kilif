#!/usr/bin/env node
// Yayından SONRA çalıştırın: node tools/indexnow.mjs [ek-url ...]
// Canlı site haritasındaki tüm adresleri IndexNow'a (Bing, Yandex, Seznam, Naver) bildirir.
// Anahtar dosyası: https://akcotokilif.com/b31dee41c4daeafc56f4f6c210cc5b63.txt (src/app/b31dee41c4daeafc56f4f6c210cc5b63.txt/route.js)
// Google IndexNow kullanmaz; Google için Search Console'dan site haritasını gönderin.

const SITE = (process.env.SITE_URL || "https://akcotokilif.com").replace(/\/$/, "");
const INDEXNOW_KEY = "b31dee41c4daeafc56f4f6c210cc5b63";
const host = new URL(SITE).host;

async function sitemapUrls() {
  const response = await fetch(`${SITE}/sitemap.xml`);
  if (!response.ok) throw new Error(`sitemap.xml okunamadı: ${response.status}`);
  const xml = await response.text();
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1].trim());
}

async function main() {
  const keyCheck = await fetch(`${SITE}/${INDEXNOW_KEY}.txt`);
  const keyText = keyCheck.ok ? (await keyCheck.text()).trim() : "";
  if (keyText !== INDEXNOW_KEY) {
    throw new Error("Anahtar dosyası canlıda yok ya da içeriği farklı. Önce siteyi yayınlayın.");
  }

  const urls = [...new Set([...(await sitemapUrls()), ...process.argv.slice(2)])].filter((url) =>
    url.startsWith(SITE)
  );
  if (!urls.length) throw new Error("Bildirilecek adres bulunamadı.");

  for (let index = 0; index < urls.length; index += 10000) {
    const urlList = urls.slice(index, index + 10000);
    const response = await fetch("https://api.indexnow.org/indexnow", {
      method: "POST",
      headers: { "content-type": "application/json; charset=utf-8" },
      body: JSON.stringify({ host, key: INDEXNOW_KEY, keyLocation: `${SITE}/${INDEXNOW_KEY}.txt`, urlList }),
    });
    console.log(`IndexNow: ${urlList.length} adres → HTTP ${response.status}`);
    if (response.status >= 400) console.log(await response.text());
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
