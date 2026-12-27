// Visual system for motion scenes and the app frame. Brand colours come from story.brand;
// everything else (type, easing, surfaces) is fixed here so every video looks designed by default.
import { loadFont as loadJakarta } from "@remotion/google-fonts/PlusJakartaSans";
import { loadFont as loadInter } from "@remotion/google-fonts/Inter";
import { loadFont as loadArabic } from "@remotion/google-fonts/IBMPlexSansArabic";
import { Easing } from "remotion";

const jak = loadJakarta("normal", { weights: ["500", "700", "800"], subsets: ["latin"] });
const inter = loadInter("normal", { weights: ["400", "500", "600", "700"], subsets: ["latin"] });
const ar = loadArabic("normal", { weights: ["400", "600", "700"], subsets: ["arabic"] });

export const FONT_DISPLAY = `${jak.fontFamily}, ${ar.fontFamily}, sans-serif`;
export const FONT_BODY = `${inter.fontFamily}, ${ar.fontFamily}, sans-serif`;
export const FONT_AR = `${ar.fontFamily}, ${inter.fontFamily}, sans-serif`;

export type Theme = {
  accent: string; accent2: string; ink: string; bg: string; bg2: string;
  text: string; muted: string; warm: string; alert: string; good: string; card: string; line: string;
  tone: "light" | "dark";
};

export function themeFrom(b: { bg?: string; bg2?: string; accent?: string; accent2?: string; text?: string; muted?: string; warm?: string }, look: "light" | "dark" = "light"): Theme {
  const base = {
    accent: b.accent || "#1C9C8C",
    accent2: b.accent2 || "#4C8DD6",
    ink: "#0A1520",
    warm: b.warm || "#F5B841",
    alert: "#F26D5B",
    good: "#3DD68C",
  };
  if (look === "light") {
    // Real-app look (Linear, Stripe, Ramp): light surface, ink text, hairline borders, brand colour as accent only.
    return { ...base, bg: "#F6F8FA", bg2: "#EDF1F4", text: "#0E1A24", muted: "#5B6B78", good: "#1F9D63", card: "#FFFFFF", line: "rgba(14,26,36,0.10)", tone: "light" };
  }
  return {
    ...base,
    bg: b.bg || "#0B1622",
    bg2: b.bg2 || "#13283B",
    text: b.text || "#F4F8FA",
    muted: b.muted || "#9DB2C3",
    card: "rgba(255,255,255,0.06)",
    line: "rgba(255,255,255,0.12)",
    tone: "dark",
  };
}

export const EASE_OUT = Easing.bezier(0.16, 1, 0.3, 1); // expo-like settle
export const EASE_IN_OUT = Easing.bezier(0.65, 0, 0.35, 1);
export const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
