"use client";

import { cn } from "@/lib/cn";
import type { LiveStatus } from "@/lib/live";

const COPY: Record<LiveStatus, { label: string; className: string; dot: string }> = {
  live: { label: "Live", className: "text-forest-700", dot: "bg-forest-500" },
  connecting: { label: "Menyambung…", className: "text-muted", dot: "bg-gold" },
  reconnecting: { label: "Menyambung ulang", className: "text-ember", dot: "bg-ember" },
};

export function ConnectionBadge({ status, tone = "light" }: { status: LiveStatus; tone?: "light" | "dark" }) {
  const item = COPY[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-semibold",
        tone === "dark" ? "bg-cream/10 " + item.className.replace("text-forest-700", "text-cream/70") : "bg-white ring-1 ring-forest-900/[0.08] " + item.className
      )}
    >
      <span className={cn("relative flex h-1.5 w-1.5", item.dot, "rounded-full")}>
        {status === "live" && <span className={cn("absolute inset-0 animate-ping rounded-full opacity-60", item.dot)} />}
      </span>
      {item.label}
    </span>
  );
}
