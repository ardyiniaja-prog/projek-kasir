"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ClipboardList,
  History,
  LayoutDashboard,
  LogOut,
  Menu as MenuIcon,
  MonitorPlay,
  Settings,
  ShoppingBag,
  Soup,
  Ticket,
  Users,
  X,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { initials } from "@/lib/format";
import type { SessionUser } from "@/lib/types";
import { logoutAction } from "@/actions/auth";
import { BrandLockup } from "@/components/brand";

type NavItem = { href: string; label: string; icon: typeof ShoppingBag; exact?: boolean };

const KASIR_NAV: NavItem[] = [
  { href: "/kasir", label: "Kasir", icon: ShoppingBag, exact: true },
  { href: "/kasir/pesanan", label: "Pesanan", icon: ClipboardList },
  { href: "/kasir/riwayat", label: "Riwayat", icon: History },
];

const ADMIN_NAV: NavItem[] = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { href: "/admin/menu", label: "Menu", icon: Soup },
  { href: "/admin/transaksi", label: "Transaksi", icon: Ticket },
  { href: "/admin/antrian", label: "Antrean", icon: Users },
  { href: "/admin/pengaturan", label: "Pengaturan", icon: Settings },
];

function useActive(pathname: string) {
  return (item: NavItem) =>
    item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`);
}

export function AppShell({
  user,
  storeName,
  logoUrl,
  children,
}: {
  user: SessionUser;
  storeName: string;
  logoUrl: string | null;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const isActive = useActive(pathname);
  const [drawer, setDrawer] = useState(false);
  const isAdmin = user.role === "admin";

  const navBlock = (items: NavItem[], label: string) => (
    <div className="mb-5">
      <p className="mb-1.5 px-3 text-[10px] font-bold uppercase tracking-[0.2em] text-cream/35">{label}</p>
      <div className="space-y-0.5">
        {items.map((item) => {
          const Icon = item.icon;
          const active = isActive(item);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setDrawer(false)}
              className={cn(
                "group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13.5px] font-semibold transition-colors",
                active ? "bg-cream/[0.10] text-cream" : "text-cream/60 hover:bg-cream/[0.06] hover:text-cream"
              )}
            >
              {active && <span className="absolute -left-3 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-full bg-gold" />}
              <Icon size={17} strokeWidth={active ? 2.2 : 1.8} className={active ? "text-gold" : ""} />
              {item.label}
            </Link>
          );
        })}
      </div>
    </div>
  );

  const sidebarInner = (
    <div className="flex h-full flex-col">
      <div className="px-5 py-5">
        <BrandLockup storeName={storeName} logoUrl={logoUrl} tone="light" href={isAdmin ? "/admin" : "/kasir"} />
      </div>

      <nav className="scrollbar-thin flex-1 overflow-y-auto px-3 py-2">
        {navBlock(KASIR_NAV, "Operasional")}
        {isAdmin && navBlock(ADMIN_NAV, "Administrasi")}
      </nav>

      <div className="p-3">
        <Link
          href="/display"
          target="_blank"
          className="group block rounded-xl border border-cream/10 bg-cream/[0.04] p-3 transition hover:bg-cream/[0.08]"
        >
          <div className="flex items-center gap-2.5">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-gold/15 text-gold">
              <MonitorPlay size={16} />
            </span>
            <div className="min-w-0">
              <p className="text-[12px] font-bold text-cream">Layar Antrean</p>
              <p className="text-[10px] text-cream/45">Buka di monitor pelanggan</p>
            </div>
          </div>
        </Link>

        <div className="mt-3 flex items-center gap-2.5 rounded-xl px-2 py-2">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-cream/10 text-[11px] font-bold text-cream">
            {initials(user.name)}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[12.5px] font-semibold text-cream">{user.name}</p>
            <p className="text-[10px] uppercase tracking-wider text-cream/40">
              {isAdmin ? "Admin" : "Kasir"}
            </p>
          </div>
          <form action={logoutAction}>
            <button
              type="submit"
              title="Keluar"
              className="grid h-8 w-8 place-items-center rounded-lg text-cream/50 transition hover:bg-cream/10 hover:text-cream"
            >
              <LogOut size={15} />
            </button>
          </form>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-dvh bg-cream">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[248px] bg-forest-900 lg:block">{sidebarInner}</aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-forest-900/[0.08] bg-cream/90 px-4 backdrop-blur lg:hidden">
        <BrandLockup storeName={storeName} logoUrl={logoUrl} href={isAdmin ? "/admin" : "/kasir"} />
        <button
          onClick={() => setDrawer(true)}
          className="grid h-9 w-9 place-items-center rounded-lg border border-forest-900/10 bg-white text-forest-900"
          aria-label="Buka menu"
        >
          <MenuIcon size={18} />
        </button>
      </header>

      {/* Mobile drawer */}
      {drawer && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-forest-950/50 backdrop-blur-sm" onClick={() => setDrawer(false)} />
          <div className="absolute inset-y-0 left-0 w-[280px] bg-forest-900 shadow-2xl animate-rise">
            <button
              onClick={() => setDrawer(false)}
              className="absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-lg text-cream/60 hover:bg-cream/10"
              aria-label="Tutup menu"
            >
              <X size={17} />
            </button>
            {sidebarInner}
          </div>
        </div>
      )}

      <div className="lg:pl-[248px]">{children}</div>

      {/* Mobile bottom nav */}
      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-forest-900/[0.08] bg-cream/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
        <div className="grid grid-cols-4">
          {(isAdmin ? [KASIR_NAV[0], KASIR_NAV[1], ADMIN_NAV[0], ADMIN_NAV[1]] : KASIR_NAV).map((item) => {
            const Icon = item.icon;
            const active = isActive(item);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex flex-col items-center gap-1 py-2.5 text-[10px] font-semibold transition",
                  active ? "text-forest-800" : "text-muted"
                )}
              >
                <Icon size={19} strokeWidth={active ? 2.3 : 1.8} className={active ? "text-forest-700" : ""} />
                {item.label}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
