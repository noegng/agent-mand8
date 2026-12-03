import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import { cn } from '@/utils/cn';
import { Provider as TooltipProvider } from '@/components/ui/tooltip';
import './globals.css';

// Police du design system AlignUI ; branchée sur --font-sans dans globals.css.
const inter = Inter({
  variable: '--font-inter',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  title: 'Agentic Markets : délégués de vote à mandat',
  description: 'Des délégués IA votent selon un mandat public ; chaque vote est vérifiable.',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang='fr' className={cn(inter.variable, 'antialiased')}>
      <body className='min-h-full bg-bg-white-0 font-sans text-text-strong-950'>
        <TooltipProvider>{children}</TooltipProvider>
      </body>
    </html>
  );
}
