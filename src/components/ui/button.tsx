import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

type Variant = "primary" | "secondary" | "outline" | "ghost" | "danger" | "gold" | "dark";
type Size = "sm" | "md" | "lg" | "icon" | "iconSm";

const VARIANTS: Record<Variant, string> = {
  primary: "bg-forest-700 text-cream hover:bg-forest-800 active:bg-forest-900 shadow-soft",
  secondary: "bg-sand text-forest-900 hover:bg-beige active:bg-beige/80",
  outline: "border border-forest-900/15 bg-white text-forest-800 hover:bg-forest-50",
  ghost: "text-forest-800 hover:bg-forest-900/[0.06]",
  danger: "bg-ember text-white hover:bg-[#9e4726]",
  gold: "bg-gold text-forest-950 hover:bg-[#b98e45]",
  dark: "bg-forest-900 text-cream hover:bg-forest-950",
};

const SIZES: Record<Size, string> = {
  sm: "h-9 px-3 text-[13px] gap-1.5",
  md: "h-11 px-4 text-sm gap-2",
  lg: "h-12 px-5 text-[15px] gap-2",
  icon: "h-11 w-11",
  iconSm: "h-8 w-8",
};

export function buttonClass(variant: Variant = "primary", size: Size = "md", className?: string) {
  return cn(
    "inline-flex select-none items-center justify-center rounded-xl font-semibold transition-all duration-200",
    "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-forest-600/20",
    "disabled:cursor-not-allowed disabled:opacity-50 active:scale-[0.985]",
    VARIANTS[variant],
    SIZES[size],
    className
  );
}

export function Button({
  variant = "primary",
  size = "md",
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size }) {
  return <button className={buttonClass(variant, size, className)} {...props} />;
}
