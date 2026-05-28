import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "SCALP AI — نظام التداول الذكي للسكالبينج",
  description:
    "منصة تداول متقدمة تعتمد على الذكاء الاصطناعي لتحليل شارتات الذهب والعملات الأجنبية وتوليد صفقات سكالب عالية الدقة.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ar" dir="rtl">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Cairo:wght@300;400;600;700;800;900&family=JetBrains+Mono:wght@400;600&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="bg-[#0a0e1a] text-slate-100 antialiased font-[Cairo] min-h-screen">
        {children}
      </body>
    </html>
  );
}
