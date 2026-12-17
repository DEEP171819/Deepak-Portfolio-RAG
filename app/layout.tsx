import type { Metadata } from "next";
import { Playfair_Display, Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";

// Editorial serif for the masthead/headlines, sans for reading body text,
// mono for the newspaper's "technical desk" metadata (dates, case numbers,
// stack lists). Self-hosted at build time by next/font - no runtime request
// to Google Fonts and no new npm dependency.
const display = Playfair_Display({
  subsets: ["latin"],
  weight: ["500", "700", "900"],
  variable: "--font-display",
});
const body = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-body",
});
const mono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-mono",
});

export const metadata: Metadata = {
  title: "Deepak Singh",
  description:
    "The personal record of Deepak Singh, a Full Stack AI Engineer - selected works, stack and an assistant that answers questions from his documents.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable} ${mono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
