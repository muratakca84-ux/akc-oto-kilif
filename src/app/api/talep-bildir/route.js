import { notifyLead } from "@/lib/panel-push";

export const dynamic = "force-dynamic";

/**
 * Teklif formu talebi kaydettikten sonra çağırır. Oturum gerekmez: yalnız az önce oluşmuş gerçek bir talep
 * bir kez bildirilir, içerik istekten değil Firestore'dan okunur.
 */
export async function POST(request) {
  const { id } = await request.json().catch(() => ({}));
  if (!/^[\w-]{6,64}$/.test(String(id || ""))) return Response.json({ ok: false }, { status: 400 });
  try {
    await notifyLead(id);
    return Response.json({ ok: true });
  } catch (error) {
    console.error("[talep-bildir]", error?.code || "", error?.message);
    return Response.json({ ok: false }, { status: 500 });
  }
}
