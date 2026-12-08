import "server-only";
import { decodeFields } from "@/lib/products";
import { mergeSiteSettings, SITE_FALLBACK } from "@/lib/site-config";

/**
 * settings/site belgesini sunucuda (Firestore REST, anahtarsız herkese açık okuma) okur.
 * Böylece ana sayfanın ilk HTML'i panelde kayıtlı metinlerle gelir ve Search Console
 * doğrulama etiketi JavaScript'e gerek kalmadan <head> içinde olur.
 * Hata olursa varsayılanlar döner; istemci yine canlı dinler.
 */
const SETTINGS_URL =
  "https://firestore.googleapis.com/v1/projects/akc-oto-kilif/databases/(default)/documents/settings/site";

export async function getSiteSettingsServer() {
  try {
    const response = await fetch(SETTINGS_URL, {
      headers: { accept: "application/json" },
      next: { revalidate: 300, tags: ["akc-settings"] },
      signal: AbortSignal.timeout(4000),
    });
    if (!response.ok) return { settings: SITE_FALLBACK, raw: {} };
    const raw = decodeFields((await response.json())?.fields || {});
    return { settings: mergeSiteSettings(raw), raw };
  } catch {
    return { settings: SITE_FALLBACK, raw: {} };
  }
}
