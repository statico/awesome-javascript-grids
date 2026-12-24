import React from "react";
import Script from "next/script";
import type { Metadata } from "next";
import "./globals.css";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/components/theme-provider";
import { Pages, SITE_URL } from "@/lib/site";

const name = "Awesome JavaScript Grids";
const { title, description } = Pages.home;
const url = SITE_URL;
const image = {
  url: url + "/jsgrids.png",
  width: "1200",
  height: "630",
  alt: "Screenshot of Awesome JavaScript Grids",
};

export const metadata: Metadata = {
  metadataBase: new URL(url),
  title,
  description,
  robots: "index,follow",
  openGraph: {
    siteName: name,
    title,
    url,
    type: "website",
    description,
    images: [
      {
        url: image.url,
        alt: image.alt,
        width: parseInt(image.width),
        height: parseInt(image.height),
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    creator: "@statico",
    title,
    description,
    site: name,
    images: [image.url],
  },
  other: {
    "twitter:url": url,
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-gray-100">
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <TooltipProvider>{children}</TooltipProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
