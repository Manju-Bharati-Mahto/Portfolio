import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "@fontsource/selawik/latin-300.css";
import "@fontsource/selawik/latin-400.css";
import "@fontsource/selawik/latin-600.css";
import "./globals.css";
import { portfolio } from "@/config/portfolio.data";

const title = `${portfolio.name} | ${portfolio.role}`;
const description = portfolio.seoDescription;

// Social networks need absolute image links. Vercel provides the production host at build time.
const vercelHost = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const siteUrl = portfolio.siteUrl || (vercelHost ? `https://${vercelHost}` : "http://localhost:3000");

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title,
  description,
  alternates: { canonical: "/" },
  openGraph: { type: "website", url: "/", siteName: portfolio.name, title, description, locale: "en_US" },
  twitter: { card: "summary_large_image", title, description },
};

export const viewport: Viewport = { themeColor: "#0b1a2b", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
