import { requireUser } from "@/lib/auth";
import { getQueueCounter, getSettings, getTodayOrders } from "@/lib/queries";
import { QueueClient } from "./queue-client";

export const metadata = { title: "Antrean" };

export default async function QueueAdminPage() {
  await requireUser(["admin"]);
  const [orders, counter, settings] = await Promise.all([getTodayOrders(), getQueueCounter(), getSettings()]);

  return (
    <QueueClient
      initialOrders={orders}
      counter={counter}
      soundEnabled={settings.sound_enabled}
      announceVoice={settings.announce_voice}
    />
  );
}
