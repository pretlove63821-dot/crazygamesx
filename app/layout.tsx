import type { Metadata, Viewport } from "next";
import { Figtree, Kanit } from "next/font/google";
import "./globals.css";

const kanit = Kanit({ weight: ["700", "800"], subsets: ["latin"], variable: "--font-kanit" });
const figtree = Figtree({ subsets: ["latin"], variable: "--font-figtree" });

export const metadata: Metadata = {
  icons: "/icon.svg",
  title: "PlayTally: daily stats for CrazyGames",
  description: "See which CrazyGames games were played most today, which are growing, which keep players coming back, and what they might earn. Updated every day. Independent and unofficial.",
};

export const viewport: Viewport = { themeColor: "#0c0724", viewportFit: "cover" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en" className={`${kanit.variable} ${figtree.variable}`}><body>{children}</body></html>;
}
