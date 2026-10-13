import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui";
import { THEME_SCRIPT } from "@/components/ThemeToggle";
import { ServiceWorker } from "@/components/ServiceWorker";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const DESCRIPTION = "3,500+ free SVG icons in 4 styles. Search, copy SVG, or use them in React, Vue, Svelte, Angular, React Native or as a web component.";

export const metadata: Metadata = {
  metadataBase: new URL("https://healing-icons.vercel.app"),
  title: { default: "Healing Icons", template: "%s · Healing Icons" },
  description: DESCRIPTION,
  alternates: { canonical: "/", languages: { en: "/", vi: "/vi" } },
  openGraph: {
    title: "Healing Icons",
    description: DESCRIPTION,
    url: "/",
    siteName: "Healing Icons",
    type: "website",
  },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f6f8f7" },
    { media: "(prefers-color-scheme: dark)", color: "#0d1311" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      // data-theme is set by THEME_SCRIPT before hydration
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="min-h-full flex flex-col">
        {children}
        <Toaster />
        <ServiceWorker />
        {/* Cookieless page views and real-user Web Vitals; enable both in the Vercel dashboard. */}
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
