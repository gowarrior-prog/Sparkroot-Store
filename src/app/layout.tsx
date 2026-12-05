import React, { Suspense } from "react";
import type { Metadata } from "next";
import { Space_Grotesk, IBM_Plex_Sans, Inter } from "next/font/google";
import "./globals.css";
import { ToastContainer } from "@/components/Toast";
import { StoreHydrator } from "@/components/StoreHydrator";
import { VisitorTracker } from "@/components/VisitorTracker";

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

const ibmPlexSans = IBM_Plex_Sans({
  variable: "--font-ibm-plex-sans",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "SparkRoot",
  description:
    "Watches, fashion, mobile accessories, kitchen, jewellery, toys and more. Free delivery over Rs. 3,000, easy returns and cash on delivery.",
  icons: {
    icon: "/spark-icon.png",
    shortcut: "/spark-icon.png",
    apple: "/spark-icon.png",
  },
  verification: {
    google: "CAJsJOcw7NdMJ2x6ZboOvWC9BqidfR_IRmMDLampmzQ",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-theme="sparkroot-light"
      data-scroll-behavior="smooth"
      className={`${spaceGrotesk.variable} ${ibmPlexSans.variable} ${inter.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col bg-bg text-fg font-sans">
        <StoreHydrator />
        <Suspense fallback={null}>
          <VisitorTracker />
        </Suspense>
        {children}
        <ToastContainer />
      </body>
    </html>
  );
}