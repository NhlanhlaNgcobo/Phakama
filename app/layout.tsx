import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { Inter } from "next/font/google";
import { cn } from "@/lib/utils";

const inter = Inter({ subsets: ["latin"], variable: "--font-sans" });

const geistSans = localFont({
  src: "./fonts/GeistVF.woff",
  variable: "--font-geist-sans",
  weight: "100 900",
});
const geistMono = localFont({
  src: "./fonts/GeistMonoVF.woff",
  variable: "--font-geist-mono",
  weight: "100 900",
});

export const metadata: Metadata = {
  title: {
    template: '%s | Phakama — SA Job Applications',
    default: 'Phakama — SA Job Applications',
  },
  description: 'Generate tailored CVs and cover letters for 10 South African job roles in one click',
  openGraph: {
    title: 'Phakama — SA Job Applications',
    description: 'Generate tailored CVs and cover letters for 10 South African job roles in one click',
    url: 'https://phakama.co.za',
    siteName: 'Phakama',
    images: [
      {
        url: 'https://phakama.co.za/og-image.jpg', // Placeholder OG image
        width: 1200,
        height: 630,
      },
    ],
    locale: 'en_ZA',
    type: 'website',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={cn("font-sans", inter.variable)}>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
