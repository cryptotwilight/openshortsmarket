import './globals.css';
import Link from 'next/link';
import Image from 'next/image';
import { ReactNode } from 'react';
import type { Metadata } from 'next';
import { WalletProvider } from '../src/lib/wallet/WalletContext';
import { ConnectWalletButton } from '../src/components/ConnectWalletButton';

export const metadata: Metadata = {
  title: 'OpenShorts Market',
  description: 'Decentralised short selling on Somnia. Multi-use USDC collateral, on-chain TP/SL, instant reactive liquidations.',
  icons: { icon: '/logo.svg', apple: '/logo.svg' },
  openGraph: {
    title: 'OpenShorts Market',
    description: 'Decentralised short selling on Somnia.',
    images: [{ url: '/logo.svg', width: 500, height: 500 }],
  },
};

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col" suppressHydrationWarning>
        <WalletProvider>
          <nav className="flex items-center justify-between px-8 py-4 glass-card m-4 rounded-2xl sticky top-4 z-50">
            <Link href="/" className="flex items-center gap-3">
              <Image src="/logo.svg" alt="OSM" width={36} height={36} className="rounded-lg" />
              <span className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-violet-500">
                OpenShorts
              </span>
            </Link>
            <div className="flex gap-6 items-center">
              <Link href="/dashboard" className="text-slate-300 hover:text-white transition">Shortsboard</Link>
              <Link href="/invest"    className="text-slate-300 hover:text-white transition">Invest</Link>
              <Link href="/admin"     className="text-slate-300 hover:text-white transition">Admin</Link>
              <Link href="/docs"      className="text-slate-300 hover:text-white transition">Docs</Link>
              <ConnectWalletButton />
            </div>
          </nav>
          <main className="flex-1 flex flex-col p-8 max-w-7xl mx-auto w-full">
            {children}
          </main>
        </WalletProvider>
      </body>
    </html>
  );
}
