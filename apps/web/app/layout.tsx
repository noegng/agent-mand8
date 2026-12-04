import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import { cn } from '@/utils/cn';
import { Provider as TooltipProvider } from '@/components/ui/tooltip';
import './globals.css';

// AlignUI design system font, wired to --font-sans in globals.css.
const inter = Inter({
  variable: '--font-inter',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  title: 'Agentic Markets: mandated voting delegates',
  description: 'AI delegates vote under a public mandate; every vote can be checked.',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang='en' className={cn(inter.variable, 'antialiased')}>
      <body className='min-h-full bg-bg-white-0 font-sans text-text-strong-950'>
        <TooltipProvider>{children}</TooltipProvider>
      </body>
    </html>
  );
}
