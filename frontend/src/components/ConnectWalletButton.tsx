'use client';
import { useWallet } from '../lib/wallet/WalletContext';

export function ConnectWalletButton() {
  const { address, isConnected, isConnecting, connect, disconnect, error } = useWallet();

  if (isConnected && address) {
    return (
      <div className="flex items-center gap-3">
        <span className="text-xs text-emerald-400 font-mono bg-emerald-500/10 px-3 py-1.5 rounded-lg border border-emerald-500/20">
          {address.slice(0, 6)}…{address.slice(-4)}
        </span>
        <button onClick={disconnect} className="text-xs text-slate-400 hover:text-red-400 transition">
          Disconnect
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-end">
      <button
        onClick={connect}
        disabled={isConnecting}
        className="btn-primary text-sm px-6 py-2 disabled:opacity-50"
        suppressHydrationWarning
      >
        {isConnecting ? 'Connecting…' : 'Connect Wallet'}
      </button>
      {error && <p className="text-xs text-red-400 mt-1">{error}</p>}
    </div>
  );
}
