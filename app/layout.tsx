import type { Metadata, Viewport } from "next";
import { Be_Vietnam_Pro } from "next/font/google";
import { SITE } from "@/lib/constants";
import "./globals.css";

const font = Be_Vietnam_Pro({
  subsets: ["vietnamese", "latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-be-vietnam",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: "EduHeritage AI 360° – Không gian học tập di sản thông minh", template: "%s | EduHeritage AI 360°" },
  description: SITE.description,
  applicationName: SITE.name,
  openGraph: {
    type: "website",
    locale: SITE.locale,
    siteName: SITE.name,
    title: "EduHeritage AI 360° – Không gian học tập di sản thông minh",
    description: SITE.description,
    url: "/",
    images: [{ url: "/og-image.jpg", width: 1200, height: 630, alt: "EduHeritage AI 360° – Không gian học tập di sản thông minh" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "EduHeritage AI 360° – Không gian học tập di sản thông minh",
    description: SITE.description,
    images: ["/og-image.jpg"],
  },
  icons: { icon: "/icon.svg" },
};

export const viewport: Viewport = { themeColor: "#0b347c", width: "device-width", initialScale: 1 };

const orgJsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "EducationalOrganization",
      "@id": `${SITE.url}/#org`,
      name: SITE.name,
      url: SITE.url,
      logo: `${SITE.url}/icon.svg`,
      description: SITE.description,
      areaServed: { "@type": "AdministrativeArea", name: "Tỉnh Quảng Ngãi" },
    },
    {
      "@type": "WebSite",
      "@id": `${SITE.url}/#website`,
      name: SITE.name,
      url: SITE.url,
      inLanguage: "vi-VN",
      publisher: { "@id": `${SITE.url}/#org` },
    },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi" className={font.variable}>
      <body className="font-sans antialiased">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(orgJsonLd) }} />
        {children}
      </body>
    </html>
  );
}
