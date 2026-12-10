import type { Metadata, Viewport } from "next";
import "./bundle.css";
import "./globals.css";
import Analytics from "./Analytics";
import DeviceProvider from "./DeviceProvider";

export const metadata: Metadata = {
  title: "여행비서",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "여행비서", statusBarStyle: "default" },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180" }],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#193656",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body>
        <Analytics />
        <DeviceProvider>{children}</DeviceProvider>
      </body>
    </html>
  );
}
