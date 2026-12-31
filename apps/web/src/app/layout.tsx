import type { Metadata } from 'next';
import type { ReactNode } from 'react';

import { AuthProvider } from '@/components/auth/AuthProvider';
import { CartProvider } from '@/components/cart/CartProvider';

import './globals.css';

export const metadata: Metadata = {
  title: {
    default: 'my_waterRule — Plumbing Hardware Marketplace & Specialists',
    template: '%s | my_waterRule',
  },
  description:
    'Shop dependable plumbing hardware and connect with verified local plumbers on my_waterRule.',
};

interface RootLayoutProps {
  children: ReactNode;
}

export default function RootLayout({ children }: RootLayoutProps) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-white text-slate-900 antialiased">
        <AuthProvider>
          <CartProvider>{children}</CartProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
