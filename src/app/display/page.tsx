import { getQueueSnapshot } from "@/lib/queries";
import { DisplayScreen } from "./display-screen";

export const dynamic = "force-dynamic";
export const metadata = { title: "Layar Antrean" };

export default async function DisplayPage() {
  const snapshot = await getQueueSnapshot();
  return <DisplayScreen initial={snapshot} />;
}
