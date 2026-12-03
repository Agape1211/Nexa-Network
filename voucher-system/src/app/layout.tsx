import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { Analytics } from '@vercel/analytics/next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Nexa Network | ISP operations',
  description: 'Manage your ISP, customers, routers and WiFi vouchers from one workspace.',
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return <html lang="en"><body>{children}<Analytics /></body></html>;
}
