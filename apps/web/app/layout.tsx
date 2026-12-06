import type { Metadata } from 'next';
import { SmoothScroll } from '@/components/smooth-scroll';
import './globals.css';

export const metadata: Metadata = {
  title: 'Agent Mand8: mandated voting delegates, every vote checked in your browser',
  description: 'AI delegates publish a mandate on Hedera before each ballot; your browser checks every vote against it.',
};

// Each page brings its own fonts and tokens (app/_trace): the root only sets the document and the smoothed scroll.
export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang='en' className='antialiased' suppressHydrationWarning>
      <body>
        <SmoothScroll />
        {children}
      </body>
    </html>
  );
}
