import type { Metadata } from 'next';
import { Archivo, JetBrains_Mono } from 'next/font/google';
import { cn } from '@/utils/cn';
import { Provider as TooltipProvider } from '@/components/ui/tooltip';
import './globals.css';

// Archivo for the interface, JetBrains Mono for figures, ids and hashes (wired in globals.css).
const archivo = Archivo({ variable: '--font-archivo', subsets: ['latin'] });
const jetbrains = JetBrains_Mono({ variable: '--font-jetbrains', subsets: ['latin'] });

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
