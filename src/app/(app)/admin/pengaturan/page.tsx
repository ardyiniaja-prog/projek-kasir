import { requireUser } from "@/lib/auth";
import { getSettings } from "@/lib/queries";
import { SettingsClient } from "./settings-client";

export const metadata = { title: "Pengaturan" };

export default async function SettingsPage() {
  await requireUser(["admin"]);
  const settings = await getSettings();
  return <SettingsClient initial={settings} />;
}
