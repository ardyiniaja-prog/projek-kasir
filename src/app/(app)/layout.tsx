import { requireActiveUser } from "@/lib/auth";
import { getSettings } from "@/lib/queries";
import { AppShell } from "@/components/app-shell";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireActiveUser();
  const settings = await getSettings();

  return (
    <AppShell user={user} storeName={settings.store_name} logoUrl={settings.logo_url}>
      {children}
    </AppShell>
  );
}
