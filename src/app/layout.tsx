import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { ToastProvider } from "@/components/toast";

const pjs = localFont({
  src: [
    { path: "../../public/fonts/pjs-400.ttf", weight: "400", style: "normal" },
    { path: "../../public/fonts/pjs-500.ttf", weight: "500", style: "normal" },
    { path: "../../public/fonts/pjs-600.ttf", weight: "600", style: "normal" },
    { path: "../../public/fonts/pjs-700.ttf", weight: "700", style: "normal" },
    { path: "../../public/fonts/pjs-800.ttf", weight: "800", style: "normal" },
  ],
  variable: "--font-pjs",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Mie Ayam POS — Kasir & Antrean",
    template: "%s · Mie Ayam POS",
  },
  description: "Sistem kasir dan display antrean digital untuk usaha mie ayam.",
};

export const viewport: Viewport = {
  themeColor: "#123227",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={pjs.variable}>
      <body className="font-sans">
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
