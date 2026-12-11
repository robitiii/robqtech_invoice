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
  applicationName: "RobQTech Billing",
  title: {
    default:
      "RobQTech Billing — Quotations, Tax Invoices & Collections for South Africa",
    template: "%s | RobQTech Billing",
  },
  description:
    "Create professional quotations, convert accepted quotes to SARS-compliant 15% VAT Tax Invoices in one click, share on WhatsApp, and get paid via SA EFT & PayShap.",
  keywords: [
    "South African invoice generator",
    "quotation software South Africa",
    "SARS tax invoice template",
    "15% VAT invoice South Africa",
    "contractor quote to invoice",
    "PayShap EFT invoice",
    "RobQTech Billing",
    "RobQTech Solutions",
  ],
  authors: [{ name: "RobQTech Solutions", url: "https://robqtech.co.za" }],
  creator: "RobQTech Solutions",
  publisher: "RobQTech Solutions",
  alternates: {
    canonical: "/",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  icons: {
    icon: "/robqtech-logo.jpg",
    shortcut: "/robqtech-logo.jpg",
    apple: "/robqtech-logo.jpg",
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
    images: [
      {
        url: "/opengraph-image",
        width: 1200,
        height: 630,
        alt: "RobQTech Billing — Quotations, Tax Invoices & Collections",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "RobQTech Billing — South African Quotations & Tax Invoices",
    description:
      "Quote fast, convert to SARS-compliant Tax Invoices in one click, and track payments effortlessly.",
    images: ["/opengraph-image"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en-ZA"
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
