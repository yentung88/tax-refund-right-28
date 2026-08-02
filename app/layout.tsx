import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "稅捐稽徵法第28條｜退稅請求權期間判斷工具",
  description:
    "依錯誤歸責對象與稅款繳納日期，動態呈現退稅請求權期間。",
  manifest: "/manifest.webmanifest",
  applicationName: "第28條退稅查詢",
  appleWebApp: {
    capable: true,
    title: "第28條退稅查詢",
    statusBarStyle: "default",
  },
  icons: {
    icon: [
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#123d67",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-Hant">
      <body>{children}</body>
    </html>
  );
}
