import './globals.css';
import type { Metadata, Viewport } from 'next';
import { LangProvider } from '@/components/LangProvider';

const DESC = '7 K-pop questions a day. The rarer your answer, the higher your score.';
export const metadata: Metadata = {
  title: 'KPOPQUIZ — Daily K-pop Quiz',
  description: DESC,
  openGraph: { title: 'KPOPQUIZ — Daily K-pop Quiz', description: DESC, type: 'website' },
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#f5f4ef' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body><LangProvider>{children}</LangProvider></body>
    </html>
  );
}
