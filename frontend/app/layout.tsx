import './globals.css';
import Link from 'next/link';
import { ReactNode } from 'react';

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col">
        <nav className="flex items-center justify-between px-8 py-4 glass-card m-4 rounded-2xl sticky top-4 z-50">
          <Link href="/" className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-violet-500">
            OpenShorts
          </Link>
          <div className="flex gap-6 items-center">
            <Link href="/dashboard" className="text-slate-300 hover:text-white transition">Dashboard</Link>
            <Link href="/invest" className="text-slate-300 hover:text-white transition">Invest</Link>
            <Link href="/admin" className="text-slate-300 hover:text-white transition">Admin</Link>
            <button className="btn-primary text-sm px-6 py-2">Connect Wallet</button>
          </div>
        </nav>
        <main className="flex-1 flex flex-col p-8 max-w-7xl mx-auto w-full">
          {children}
        </main>
      </body>
    </html>
  );
}
