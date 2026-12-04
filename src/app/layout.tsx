import type { Metadata, Viewport } from "next";
import { Bodoni_Moda, Hanken_Grotesk } from "next/font/google";
import "./globals.css";

const bodoni = Bodoni_Moda({ subsets: ["latin"], variable: "--font-bodoni", display: "swap" });
const hanken = Hanken_Grotesk({ subsets: ["latin"], variable: "--font-hanken", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
  title: { default: "CUTRUS — Premium beauty and lifestyle in Bangladesh", template: "%s · CUTRUS" },
  description: "Shop skincare, makeup, fragrance, fashion and lifestyle essentials with cash on delivery across Bangladesh.",
  applicationName: "CUTRUS", icons: { icon: "/icons/icon-192.png", apple: "/icons/icon-192.png" },
};
export const viewport: Viewport = { themeColor: "#5a1830", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en" className={`${bodoni.variable} ${hanken.variable}`}><body>{children}</body></html>;
}
