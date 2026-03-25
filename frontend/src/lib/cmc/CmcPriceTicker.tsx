'use client';
import { useCmcPrices, CmcQuote } from './useCmcPrices';
import { SUPPORTED_TOKENS } from '../contracts/addresses';

function formatPrice(price: number): string {
  if (price === 0) return '—';
  if (price < 0.0001) return price.toFixed(8);
  if (price < 1)      return price.toFixed(6);
  return price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function Arrow({ direction }: { direction: CmcQuote['direction'] }) {
  if (direction === 'up')   return <span className="text-emerald-400 text-lg leading-none">↑</span>;
  if (direction === 'down') return <span className="text-red-400 text-lg leading-none">↓</span>;
  return <span className="text-slate-500 text-lg leading-none">→</span>;
}

function ChangeLabel({ value }: { value: number }) {
  const positive = value >= 0;
  return (
    <span className={`text-xs font-mono ${positive ? 'text-emerald-400' : 'text-red-400'}`}>
      {positive ? '+' : ''}{value.toFixed(2)}%
    </span>
  );
}

export function CmcPriceTicker() {
  const { prices, lastUpdated, error, refresh } = useCmcPrices();

  return (
    <div className="glass-card p-4 mt-4">
      <div className="flex justify-between items-center mb-3">
        <h3 className="text-sm font-bold text-slate-200">Live Market Prices</h3>
        <button
          onClick={refresh}
          className="text-xs text-slate-500 hover:text-slate-300 transition"
          suppressHydrationWarning
        >
          {lastUpdated
            ? `CMC ${lastUpdated.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })} ↻`
            : 'Loading…'}
        </button>
      </div>

      {error && (
        <p className="text-xs text-red-400 mb-2">{error}</p>
      )}

      <div className="space-y-2">
        {SUPPORTED_TOKENS.map(token => {
          const q = prices[token.symbol];
          return (
            <div
              key={token.symbol}
              className="flex items-center justify-between py-2 px-3 rounded-lg bg-slate-800/50 border border-slate-700/40"
            >
              {/* Token identity */}
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-sm font-bold text-white w-12 shrink-0">{token.symbol}</span>
                <span className="text-xs text-slate-400 truncate">{token.name}</span>
              </div>

              {/* Price + arrow */}
              <div className="flex items-center gap-2 shrink-0">
                {q ? (
                  <>
                    <Arrow direction={q.direction} />
                    <span className="text-sm font-mono text-white">${formatPrice(q.price)}</span>
                    <div className="flex flex-col items-end gap-0.5 ml-1">
                      <span className="text-[10px] text-slate-500 leading-none">1h</span>
                      <ChangeLabel value={q.change1h} />
                    </div>
                    <div className="flex flex-col items-end gap-0.5">
                      <span className="text-[10px] text-slate-500 leading-none">24h</span>
                      <ChangeLabel value={q.change24h} />
                    </div>
                  </>
                ) : (
                  <span className="text-xs text-slate-500">—</span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <p className="text-[10px] text-slate-600 mt-2 text-right">Powered by CoinMarketCap · refreshes every 30s</p>
    </div>
  );
}
