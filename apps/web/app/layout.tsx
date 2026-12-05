import type { Metadata } from 'next';
import localFont from 'next/font/local';
import { cn } from '@/utils/cn';
import { Provider as TooltipProvider } from '@/components/ui/tooltip';
import './globals.css';

// Archivo for the interface, JetBrains Mono for figures, ids and hashes (wired in globals.css). Self-hosted variable
// fonts (SIL OFL, latin subset from Fontsource): the build needs no network and the page calls no font server.
const archivo = localFont({ src: './fonts/archivo-latin-wght.woff2', variable: '--font-archivo', weight: '100 900', display: 'swap' });
const jetbrains = localFont({ src: './fonts/jetbrains-mono-latin-wght.woff2', variable: '--font-jetbrains', weight: '100 800', display: 'swap' });

export const metadata: Metadata = {
  title: 'Agent Mand8: mandated voting delegates, every vote verified in your browser',
  description: 'AI delegates publish a mandate on Hedera before each ballot; your browser checks every vote against it.',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang='en' className={cn(archivo.variable, jetbrains.variable, 'antialiased')}>
      <body>
        <TooltipProvider>{children}</TooltipProvider>
      </body>
    </html>
  );
}
