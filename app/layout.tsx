import type { Metadata } from "next";
import { Outfit, Be_Vietnam_Pro, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { SmoothScroll } from "@/components/layout/SmoothScroll";
import { Analytics } from "@/components/logic/Analytics";
import { SITE } from "@/lib/site";

const outfit = Outfit({ subsets: ["latin", "latin-ext"], variable: "--font-outfit" });
const viFont = Be_Vietnam_Pro({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-vi",
});
const mono = JetBrains_Mono({ subsets: ["latin", "latin-ext", "vietnamese"], variable: "--font-mono" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: `${SITE.siteName} | ${SITE.title}`,
  description: SITE.description,
  openGraph: {
    title: `${SITE.siteName} | ${SITE.title}`,
    description: SITE.description,
    url: SITE.url,
    siteName: SITE.siteName,
    type: "website",
  },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${outfit.variable} ${viFont.variable} ${mono.variable}`}>
      <body className="antialiased bg-black text-white">
        <Analytics />
        <SmoothScroll>{children}</SmoothScroll>
      </body>
    </html>
  );
}