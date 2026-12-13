import { getQueueSnapshot } from "@/lib/queries";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const snapshot = await getQueueSnapshot();
    return Response.json(snapshot, {
      headers: { "Cache-Control": "no-store, max-age=0" },
    });
  } catch (error) {
    console.error("display snapshot gagal", error);
    return Response.json({ error: "unavailable" }, { status: 503 });
  }
}
