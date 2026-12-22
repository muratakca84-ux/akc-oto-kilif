import { revalidatePath, revalidateTag } from "next/cache";
import { DOCS_URL } from "@/lib/firestore-rest";

export const dynamic = "force-dynamic";

function uidOf(token) {
  try {
    const uid = JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString("utf8")).user_id;
    return /^[\w-]{1,128}$/.test(uid) ? uid : "";
  } catch {
    return "";
  }
}

/**
 * Yönetici ürün kaydedince katalog önbelleğini boşaltır. Yetki: kullanıcının kendi oturum
 * anahtarıyla admins/{uid} belgesi okunur; anahtarı Firestore doğrular, sahtesi reddedilir.
 */
export async function POST(request) {
  const token = (request.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  const uid = uidOf(token);
  if (!uid) return Response.json({ ok: false }, { status: 401 });

  try {
    const response = await fetch(`${DOCS_URL}/admins/${uid}`, {
      headers: { authorization: `Bearer ${token}` },
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) return Response.json({ ok: false }, { status: 403 });
    const admin = await response.json();
    if (admin?.fields?.isActive?.booleanValue === false) return Response.json({ ok: false }, { status: 403 });
  } catch {
    return Response.json({ ok: false }, { status: 503 });
  }

  revalidateTag("akc-products", { expire: 0 });
  revalidatePath("/urunler", "layout");
  revalidatePath("/arac/[marka]/[model]", "page");
  revalidatePath("/arac/[marka]", "page");
  revalidatePath("/sitemap.xml");
  return Response.json({ ok: true });
}
