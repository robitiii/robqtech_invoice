import { ClerkProvider } from "@clerk/nextjs";
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://invoice.robqtech.co.za"),
  applicationName: "RobQTech Billing",
  title: {
    default:
      "RobQTech Billing — Send Quotes & Invoices on WhatsApp in 15s | South Africa",
    template: "%s | RobQTech Billing",
  },
  description:
    "Create and send A4 quotes & invoices on WhatsApp in 15 seconds. Built for South African electricians, plumbers, solar installers, contractors, and freelancers—with 15% SARS VAT, PayShap/EFT, and payment tracking.",
  keywords: [
    "RobQTech invoicing",
    "RobQTech Billing",
    "RobQTech Solutions",
    "invoicing app South Africa",
    "invoice software for contractors South Africa",
    "electrician quote and invoice app",
    "plumber invoicing software South Africa",
    "solar installer quotation software",
    "builder and handyman invoice app",
    "maintenance company invoicing South Africa",
    "freelancer invoice generator South Africa",
    "WhatsApp invoice generator",
    "SARS 15% VAT tax invoice",
    "PayShap EFT invoice",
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
  verification: {
    google: "u_4C2_yYrRoFV12c-k5idNTlI6joyE0rDWSVwej4i5g",
  },
  icons: {
    icon: "/robqtech-logo.jpg",
    shortcut: "/robqtech-logo.jpg",
    apple: "/robqtech-logo.jpg",
  },
  openGraph: {
    title:
      "RobQTech Billing — Send Quotes & Invoices on WhatsApp in 15 Seconds",
    description:
      "Built for South African contractors, electricians, plumbers, solar installers, and freelancers. Quote fast, convert to 15% VAT Tax Invoices, and track payments.",
    url: "https://invoice.robqtech.co.za/",
    siteName: "RobQTech Billing",
    locale: "en_ZA",
    type: "website",
    images: [
      {
        url: "/opengraph-image",
        width: 1200,
        height: 630,
        alt: "RobQTech Billing — Send Quotes & Invoices on WhatsApp in 15s",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "RobQTech Billing — Send Quotes & Invoices on WhatsApp in 15s",
    description:
      "Built for South African contractors, electricians, plumbers, solar installers, and freelancers.",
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
