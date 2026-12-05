import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Support Queue — Support Operations',
  description: 'A fictional support ticket queue used for a software stabilization case study.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
