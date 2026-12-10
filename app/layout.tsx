import type { Metadata, Viewport } from "next";
import { DemoBanner } from "@/components/DemoBanner";
import { SiteHeader } from "@/components/Logo";
import { arabicFont, bodyFont, displayFont } from "./fonts";
import "./theme.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "Sufra Loop",
  description:
    "Turn tonight's iftar shortfall into one live number that neighbours can fill with plates before Maghrib.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#faf6f1",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${displayFont.variable} ${bodyFont.variable} ${arabicFont.variable}`}
    >
      <body>
        <DemoBanner />
        <SiteHeader />
        <main className="page">{children}</main>
      </body>
    </html>
  );
}
