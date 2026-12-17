import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import PWA from "@/components/pwa";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: {
    default: "Skulii ERP - School Management System",
    template: "%s | Skulii ERP",
  },
  description: "Complete school management ERP for modern institutions",
  applicationName: "Skulii ERP",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    title: "Skulii",
    statusBarStyle: "default",
  },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/icon-180.png", sizes: "180x180", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#3b82f6",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="bg-background text-foreground antialiased">
        {children}
        <PWA />
      </body>
    </html>
  );
}
