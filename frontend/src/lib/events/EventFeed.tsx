'use client';
import { useState } from 'react';
import { ProtocolEvent } from './useProtocolEvents';
import { SUPPORTED_TOKENS, CONTRACTS, explorerTx } from '../../lib/contracts/addresses';

const TYPE_COLORS: Record<string, string> = {
  ShortOpened:      'text-blue-400',
  ShortClosed:      'text-emerald-400',
  Liquidated:       'text-red-400',
  Deposited:        'text-violet-400',
  Withdrawn:        'text-orange-400',
  PriceUpdated:     'text-yellow-400',
  FallbackPriceSet: 'text-yellow-400',
  DiaKeySet:        'text-slate-400',
};

function tokenLabel(addr: string): string {
  const t = SUPPORTED_TOKENS.find(t => t.address.toLowerCase() === addr?.toLowerCase());
  if (t) return t.symbol;
  if (addr?.toLowerCase() === CONTRACTS.USDC.toLowerCase()) return 'USDC';
  if (addr?.toLowerCase() === CONTRACTS.USDT.toLowerCase()) return 'USDT';
  return addr?.slice(0, 6) + '…';
}

function summarise(e: ProtocolEvent): string {
  switch (e.type) {
    case 'ShortOpened':
      return `Short #${e.args.posId} opened by ${e.args.user?.slice(0,8)}…`;
    case 'ShortClosed':
      return `Short #${e.args.posId} closed`;
    case 'Liquidated':
      return `Short #${e.args.posId} LIQUIDATED`;
    case 'Deposited':
      return `Deposit ${(Number(e.args.amount)/1e6).toFixed(2)} USDC`;
    case 'Withdrawn':
      return `Withdraw ${(Number(e.args.amount)/1e6).toFixed(2)} USDC`;
    case 'PriceUpdated': {
      const sym   = tokenLabel(e.args.token);
      const price = Number(e.args.newPrice) / 1e6;
      const fmt   = price < 0.01 ? price.toFixed(8) : price.toFixed(4);
      return `${sym} → $${fmt}`;
    }
    case 'FallbackPriceSet': {
      const sym   = tokenLabel(e.args.token);
      const price = Number(e.args.price) / 1e6;
      const fmt   = price < 0.01 ? price.toFixed(8) : price.toFixed(4);
      return `${sym} → $${fmt}`;
    }
    default:
      return e.type;
  }
}

export function EventFeed({ events, onClear }: { events: ProtocolEvent[]; onClear: () => void }) {
  const [showAll, setShowAll] = useState(false);

  const maxBlock = events.length > 0 ? Math.max(...events.map(e => e.blockNum)) : 0;
  const filtered = showAll ? events : events.filter(e => e.blockNum >= maxBlock - 1500);

  return (
    <div className="glass-card p-4">
      <div className="flex justify-between items-center mb-3">
        <h3 className="text-sm font-bold text-slate-200">Live Events</h3>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowAll(v => !v)}
            className="text-xs text-slate-400 hover:text-slate-200 transition px-2 py-0.5 rounded border border-slate-700/50 bg-slate-800/40"
            suppressHydrationWarning
          >
            {showAll ? 'All' : 'Last 5 min'}
          </button>
          <button onClick={onClear} className="text-xs text-slate-500 hover:text-slate-300 transition" suppressHydrationWarning>Clear</button>
        </div>
      </div>
      <div className="space-y-1.5 max-h-64 overflow-y-auto">
        {events.length === 0 && (
          <p className="text-xs text-slate-500 text-center py-4">Listening for on-chain events…</p>
        )}
        {events.length > 0 && filtered.length === 0 && !showAll && (
          <p className="text-xs text-slate-500 text-center py-4">No events in last 5 min — switch to All to see history</p>
        )}
        {filtered.map(e => (
          <div key={e.id} className="flex items-start gap-2 text-xs border-b border-slate-800/50 pb-1.5">
            <span className="text-slate-500 shrink-0 font-mono tabular-nums">
              {e.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
            </span>
            <span className={`font-bold shrink-0 ${TYPE_COLORS[e.type] ?? 'text-white'}`}>
              {e.type}
            </span>
            <span className="text-slate-400 flex-1">{summarise(e)}</span>
            <a
              href={explorerTx(e.txHash ?? '')}
              target="_blank"
              rel="noopener noreferrer"
              className="text-slate-600 shrink-0 font-mono hover:text-blue-400 transition"
              title="View transaction on explorer"
            >
              #{e.blockNum}
            </a>
          </div>
        ))}
      </div>
    </div>
  );
}
