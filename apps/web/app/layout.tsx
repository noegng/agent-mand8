import type { Metadata } from 'next';
import localFont from 'next/font/local';
import { cn } from '@/utils/cn';
import { SmoothScroll } from '@/components/smooth-scroll';
import './globals.css';

// Geist for the interface and the giant display lines, Geist Mono for figures, labels and hashes, Instrument Serif
// italic for the one word a sentence turns on. All self-hosted (SIL OFL, latin subsets from Fontsource): the build
// needs no network and the page calls no font server.
const geist = localFont({ src: './fonts/geist-latin-wght.woff2', variable: '--font-geist', weight: '100 900', display: 'swap' });
const geistMono = localFont({ src: './fonts/geist-mono-latin-wght.woff2', variable: '--font-geist-mono', weight: '100 900', display: 'swap' });
const instrument = localFont({ src: './fonts/instrument-serif-latin-italic.woff2', variable: '--font-instrument', weight: '400', style: 'italic', display: 'swap' });

export const metadata: Metadata = {
  title: 'Agent Mand8: mandated voting delegates, every vote checked in your browser',
  description: 'AI delegates publish a mandate on Hedera before each ballot; your browser checks every vote against it.',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang='en' className={cn(geist.variable, geistMono.variable, instrument.variable, 'antialiased')} suppressHydrationWarning>
      <body>
        <SmoothScroll />
        {children}
      </body>
    </html>
  );
}
