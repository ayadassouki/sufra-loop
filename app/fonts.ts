import { Barlow_Condensed, DM_Sans, Noto_Naskh_Arabic } from "next/font/google";

// Font choices live here; app/theme.css maps them to --font-display / --font-body / --font-arabic.
export const displayFont = Barlow_Condensed({
  subsets: ["latin"],
  weight: ["600"],
  variable: "--font-display-src",
  display: "swap",
});

export const bodyFont = DM_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  variable: "--font-body-src",
  display: "swap",
});

export const arabicFont = Noto_Naskh_Arabic({
  subsets: ["arabic"],
  weight: ["600"],
  variable: "--font-arabic-src",
  display: "swap",
});
