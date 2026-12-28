import type { Metadata, Viewport } from "next";
import { Inter, Manrope } from "next/font/google";
import { MotionProvider, ToastProvider } from "@/components/ui";
import { getSiteUrl, SEO_KEYWORDS } from "@/lib/seo";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
  display: "swap",
});

const siteUrl = getSiteUrl();
const defaultTitle =
  "NCworld (Nice Computer World) — Laptop & Computer Showroom in Gajraula";
const defaultDescription =
  "NCworld (NC World / Nice Computer World) in Gajraula Chopla, District Moradabad, UP. Browse laptops, desktop computers, LED TVs & monitors online, hold for 24 hours or book a visit, and buy in store.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: defaultTitle,
    template: `%s | NCworld (Nice Computer World) Gajraula`,
  },
  description: defaultDescription,
  keywords: SEO_KEYWORDS,
  applicationName: "NCworld — Nice Computer World",
  authors: [{ name: "NCworld (Nice Computer World)" }],
  creator: "NCworld",
  publisher: "NCworld (Nice Computer World)",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: siteUrl,
    siteName: "NCworld — Nice Computer World Gajraula",
    title: defaultTitle,
    description: defaultDescription,
    images: [
      {
        url: "/ncworld-brand-logo.png",
        alt: "NCworld — Nice Computer World Gajraula",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: defaultTitle,
    description: defaultDescription,
    images: ["/ncworld-brand-logo.png"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#FFFFFF",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${manrope.variable}`}>
      <body className="bg-bg font-sans text-ink antialiased">
        <MotionProvider>
          <ToastProvider>{children}</ToastProvider>
        </MotionProvider>
      </body>
    </html>
  );
}
