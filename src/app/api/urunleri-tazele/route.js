import { revalidatePath, revalidateTag } from "next/cache";
import { requireAdmin } from "@/lib/admin-request";

export const dynamic = "force-dynamic";

/** Yönetici ürün kaydedince katalog önbelleğini boşaltır. */
export async function POST(request) {
  const { status } = await requireAdmin(request);
  if (status) return Response.json({ ok: false }, { status });

  revalidateTag("akc-products", { expire: 0 });
  revalidatePath("/urunler", "layout");
  revalidatePath("/arac/[marka]/[model]", "page");
  revalidatePath("/arac/[marka]", "page");
  revalidatePath("/sitemap.xml");
  return Response.json({ ok: true });
}
