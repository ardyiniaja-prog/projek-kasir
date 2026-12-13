import Link from "next/link";
import { Soup } from "lucide-react";
import { cn } from "@/lib/cn";

export function BrandMark({
  size = "md",
  variant = "dark",
  logoUrl,
  className,
}: {
  size?: "sm" | "md" | "lg";
  variant?: "dark" | "light";
  logoUrl?: string | null;
  className?: string;
}) {
  const box = size === "sm" ? "h-9 w-9" : size === "lg" ? "h-14 w-14" : "h-11 w-11";
  const icon = size === "sm" ? 18 : size === "lg" ? 28 : 22;

  if (logoUrl) {
    return (
      <span className={cn("relative overflow-hidden rounded-xl ring-1 ring-black/10", box, className)}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={logoUrl} alt="Logo usaha" className="h-full w-full object-cover" />
      </span>
    );
  }

  return (
    <span
      className={cn(
        "grid place-items-center rounded-xl",
        box,
        variant === "dark" ? "bg-forest-700 text-cream" : "bg-cream/10 text-cream ring-1 ring-cream/20",
        className
      )}
    >
      <Soup size={icon} strokeWidth={1.8} />
    </span>
  );
}

export function BrandLockup({
  storeName,
  logoUrl,
  tone = "dark",
  compact = false,
  href = "/",
}: {
  storeName: string;
  logoUrl?: string | null;
  tone?: "dark" | "light";
  compact?: boolean;
  href?: string;
}) {
  return (
    <Link href={href} className="flex items-center gap-3">
      <BrandMark logoUrl={logoUrl} variant={tone === "light" ? "light" : "dark"} />
      {!compact && (
        <span className="leading-tight">
          <span
            className={cn(
              "block text-[15px] font-extrabold tracking-tight",
              tone === "light" ? "text-cream" : "text-forest-900"
            )}
          >
            {storeName}
          </span>
          <span
            className={cn(
              "block text-[10px] font-semibold uppercase tracking-[0.22em]",
              tone === "light" ? "text-cream/50" : "text-muted"
            )}
          >
            Kasir &amp; Antrean
          </span>
        </span>
      )}
    </Link>
  );
}
