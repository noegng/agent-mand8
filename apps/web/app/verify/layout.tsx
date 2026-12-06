import type { Metadata } from 'next';
import { display, mono } from '../_trace/fonts';

export const metadata: Metadata = {
  title: 'Live verifier · Agent Mand8',
  description: 'Pick a ballot: your browser reads Hedera and ENS and checks each AI delegate’s vote against its published mandate.',
};

// The live verifier, in the landing page's instrument (fonts, tokens and status strip from app/_trace).
export default function VerifyLayout({ children }: { children: React.ReactNode }) {
  return <div className={`${display.variable} ${mono.variable}`}>{children}</div>;
}
