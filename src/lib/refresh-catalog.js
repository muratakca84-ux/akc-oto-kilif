import { auth } from "@/lib/firebase";

/** Ürün değişince sitedeki katalog ve ürün sayfalarının önbelleğini tazeler. Başarısızsa site 5 dakikada kendisi tazelenir. */
export async function refreshCatalog() {
  try {
    const token = await auth.currentUser?.getIdToken();
    if (!token) return false;
    const response = await fetch("/api/urunleri-tazele", { method: "POST", headers: { authorization: `Bearer ${token}` } });
    return response.ok;
  } catch {
    return false;
  }
}
