import { NextResponse } from "next/server";
import { exportData } from "@/lib/server/app";
import { getViewer } from "@/lib/server/session";

/** Data portability: everything stored about the subscriber, as JSON. Works even after access ends. */
export async function GET() {
  const v = await getViewer();
  if (!v) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const data = await exportData(v.subscriberId);
  return new NextResponse(JSON.stringify(data, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="my-data-${new Date().toISOString().slice(0, 10)}.json"`,
      "Cache-Control": "no-store",
    },
  });
}
