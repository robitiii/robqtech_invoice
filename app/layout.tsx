import { ClerkProvider } from "@clerk/nextjs";
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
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
  metadataBase: new URL("https://invoice.robqtech.co.za"),
  title:
    "RobQTech Billing — Quotations, Tax Invoices & Collections for South Africa",
  description:
    "Create professional quotations, convert accepted quotes to SARS-compliant 15% VAT Tax Invoices in one click, share on WhatsApp, and get paid via SA EFT & PayShap.",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title:
      "RobQTech Billing — From Quotation to Paid Invoice for South African Businesses",
    description:
      "Professional quotations, 1-click Quote-to-Invoice conversion, 15% SARS VAT Tax Invoices, WhatsApp PDFs, and automated overdue reminders.",
    url: "https://invoice.robqtech.co.za/",
    siteName: "RobQTech Solutions",
    locale: "en_ZA",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "RobQTech Billing — South African Quotations & Tax Invoices",
    description:
      "Quote fast, convert to SARS-compliant Tax Invoices in one click, and track payments effortlessly.",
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
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-slate-50 text-slate-900">
        <ClerkProvider>
          {children}
        </ClerkProvider>
      </body>
    </html>
  );
}
