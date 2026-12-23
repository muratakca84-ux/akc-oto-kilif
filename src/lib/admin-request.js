import { DOCS_URL } from "@/lib/firestore-rest";

function uidOf(token) {
  try {
    const uid = JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString("utf8")).user_id;
    return /^[\w-]{1,128}$/.test(uid) ? uid : "";
  } catch {
    return "";
  }
}

/**
 * İstek yetkili bir yöneticiden mi? Kullanıcının kendi oturum anahtarıyla admins/{uid} belgesi okunur;
 * anahtarı Firestore doğrular, sahtesi reddedilir. Dönüş: { uid } veya { status } (401/403/503).
 */
export async function requireAdmin(request) {
  const token = (request.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  const uid = uidOf(token);
  if (!uid) return { status: 401 };

  try {
    const response = await fetch(`${DOCS_URL}/admins/${uid}`, {
      headers: { authorization: `Bearer ${token}` },
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) return { status: 403 };
    const admin = await response.json();
    return admin?.fields?.isActive?.booleanValue === false ? { status: 403 } : { uid };
  } catch {
    return { status: 503 };
  }
}
