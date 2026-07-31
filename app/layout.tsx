import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "稅捐稽徵法第28條｜退稅請求權期間判斷工具",
  description:
    "依錯誤歸責對象與稅款繳納日期，動態呈現退稅請求權期間。",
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
