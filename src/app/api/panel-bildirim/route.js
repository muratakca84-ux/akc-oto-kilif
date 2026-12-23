import { requireAdmin } from "@/lib/admin-request";
import { cleanSubscription, publicKey, removeDevice, saveDevice, sendTest } from "@/lib/panel-push";

export const dynamic = "force-dynamic";

async function handle(request, work) {
  const admin = await requireAdmin(request);
  if (admin.status) return Response.json({ ok: false }, { status: admin.status });
  try {
    return await work(admin.uid);
  } catch (error) {
    console.error("[panel-bildirim]", error?.code || "", error?.message);
    return Response.json({ ok: false }, { status: 500 });
  }
}

export const GET = (request) => handle(request, async () => Response.json({ ok: true, publicKey: await publicKey() }));

/** Bu cihazı kaydeder. test: true ise deneme bildirimi de gönderir. */
export const POST = (request) =>
  handle(request, async (uid) => {
    const input = await request.json().catch(() => ({}));
    const subscription = cleanSubscription(input.subscription);
    if (!subscription) return Response.json({ ok: false }, { status: 400 });
    await saveDevice(uid, subscription, input.label);
    return Response.json({ ok: input.test ? await sendTest(subscription.endpoint) : true });
  });

export const DELETE = (request) =>
  handle(request, async () => {
    const { endpoint } = await request.json().catch(() => ({}));
    if (endpoint) await removeDevice(String(endpoint));
    return Response.json({ ok: true });
  });
