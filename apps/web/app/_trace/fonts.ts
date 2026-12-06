import localFont from 'next/font/local';

// Red Hat Display for the headlines, Red Hat Mono for every legend and readout: an instrument's two voices.
// Shared by the landing page and the live verifier.
export const display = localFont({ src: './fonts/red-hat-display.woff2', variable: '--font-rhd', weight: '300 900', display: 'swap' });
export const mono = localFont({ src: './fonts/red-hat-mono.woff2', variable: '--font-rhm', weight: '300 700', display: 'swap' });
