import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import Providers from "@/components/providers";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "InsightWise - AI-Powered Document Analysis",
  description: "Transform your qualitative data into actionable insights with AI. Upload documents, generate themes, and chat with your data.",
  keywords: ["InsightWise", "document analysis", "AI insights", "qualitative data", "chat with data", "themes", "summaries"],
  authors: [{ name: "InsightWise Team" }],
  icons: {
    icon: "/logo.svg",
  },
  openGraph: {
    title: "InsightWise",
    description: "AI-powered document analysis and insights platform",
    url: "https://insightwise.ai",
    siteName: "InsightWise",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "InsightWise",
    description: "AI-powered document analysis and insights platform",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground`}
      >
        <Providers>
          {children}
        </Providers>
        <Toaster />
      </body>
    </html>
  );
}
