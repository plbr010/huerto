import { redirect } from "next/navigation";
import { getViewer } from "@/lib/server/session";

export default async function Home() {
  const v = await getViewer();
  redirect(v?.status === "active" ? "/today" : v ? `/access?status=${v.status}` : "/access");
}
