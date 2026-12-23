import type { Metadata } from "next";
import { Figtree, Lilita_One } from "next/font/google";
import "./globals.css";

const lilita = Lilita_One({ weight: "400", subsets: ["latin"], variable: "--font-lilita" });
const figtree = Figtree({ subsets: ["latin"], variable: "--font-figtree" });

export const metadata: Metadata = {
  title: "PlayTally: daily stats for CrazyGames",
  description: "See which CrazyGames games were played most today, which are growing, which keep players coming back, and what they might earn. Updated every day. Independent and unofficial.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en" className={`${lilita.variable} ${figtree.variable}`}><body>{children}</body></html>;
}
