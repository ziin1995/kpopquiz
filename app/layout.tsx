import './globals.css';
import type { Metadata, Viewport } from 'next';
import { LangProvider } from '@/components/LangProvider';
import { SITE_URL, SITE_NAME, SITE_TITLE, SITE_DESC, KEYWORDS } from '@/lib/site';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: SITE_TITLE, template: `%s | ${SITE_NAME}` },
  description: SITE_DESC,
  keywords: KEYWORDS,
  applicationName: SITE_NAME,
  category: 'games',
  alternates: { canonical: '/' },
  openGraph: {
    type: 'website', url: '/', siteName: SITE_NAME, title: SITE_TITLE, description: SITE_DESC, locale: 'en_US',
  },
  twitter: { card: 'summary_large_image', title: SITE_TITLE, description: SITE_DESC },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, 'max-image-preview': 'large' } },
  verification: {
    google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || undefined,
    other: process.env.NEXT_PUBLIC_NAVER_SITE_VERIFICATION
      ? { 'naver-site-verification': process.env.NEXT_PUBLIC_NAVER_SITE_VERIFICATION } : undefined,
  },
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#f5f4ef' };

const jsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    { '@type': 'WebSite', '@id': `${SITE_URL}/#website`, url: SITE_URL, name: SITE_NAME, description: SITE_DESC, inLanguage: 'en',
      publisher: { '@id': `${SITE_URL}/#org` } },
    { '@type': 'Organization', '@id': `${SITE_URL}/#org`, name: SITE_NAME, url: SITE_URL,
      logo: { '@type': 'ImageObject', url: `${SITE_URL}/kpquizzle-logo.png`, width: 820, height: 270 } },
    {
      '@type': 'WebApplication', '@id': `${SITE_URL}/#app`, name: SITE_NAME, url: SITE_URL,
      applicationCategory: 'GameApplication', genre: ['Trivia', 'Music', 'K-pop'], operatingSystem: 'Any',
      browserRequirements: 'Requires JavaScript', isAccessibleForFree: true,
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }, description: SITE_DESC,
    },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
        <LangProvider>{children}</LangProvider>
      </body>
    </html>
  );
}
