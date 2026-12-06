import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Suspense } from "react";
import { QueryProvider } from "@/providers/query-provider";
import DashboardShell from "@/components/layout/dashboard-shell";

import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Multi-Document Intelligence Workbench",
  description:
    "AI-powered multi-document analysis, extraction, comparison and intelligence workbench.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <QueryProvider>
          <Suspense fallback={<div className="min-h-screen bg-gray-50" />}>
            <DashboardShell>{children}</DashboardShell>
          </Suspense>
        </QueryProvider>
      </body>
    </html>
  );
}
