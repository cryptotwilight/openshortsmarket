'use client';
import { TradeRecord } from './useTradingHistory';
import { explorerTx } from '../contracts/addresses';
import { fmt6 } from '../contracts/useContracts';

const closerLabel = (c: TradeRecord['closedBy']) => {
  if (c === 'reactivity') return { label: 'Somnia Reactivity', cls: 'text-violet-400 bg-violet-500/10 border-violet-500/30' };
  if (c === 'tp-sl')      return { label: 'TP/SL Auto',        cls: 'text-blue-400 bg-blue-500/10 border-blue-500/30' };
  return                         { label: 'Manual',             cls: 'text-slate-400 bg-slate-700/40 border-slate-600/30' };
};

export function TradingHistory({ history, loading }: { history: TradeRecord[]; loading: boolean }) {
  return (
    <section className="glass-card p-8">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-bold text-slate-100">Trading History</h2>
        {loading && <span className="text-xs text-slate-400">Loading…</span>}
      </div>

      {history.length === 0 && !loading && (
        <p className="text-sm text-slate-500 text-center py-8">No closed positions yet.</p>
      )}

      {history.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-300">
            <thead className="text-xs text-slate-400 uppercase bg-slate-800/50">
              <tr>
                <th className="px-3 py-3 rounded-tl-lg">ID</th>
                <th className="px-3 py-3">Token</th>
                <th className="px-3 py-3">Borrowed</th>
                <th className="px-3 py-3">Entry USDT</th>
                <th className="px-3 py-3">Locked USDC</th>
                <th className="px-3 py-3">Profit / Loss</th>
                <th className="px-3 py-3">Outcome</th>
                <th className="px-3 py-3">Closed By</th>
                <th className="px-3 py-3">Time</th>
                <th className="px-3 py-3 rounded-tr-lg">Tx</th>
              </tr>
            </thead>
            <tbody>
              {history.map(r => {
                const { label, cls } = closerLabel(r.closedBy);
                const isProfit = r.profitUsdt > 0n;
                return (
                  <tr key={r.txHash + r.posId} className="border-b border-slate-700/30 hover:bg-slate-800/30 transition">
                    <td className="px-3 py-3 font-mono text-slate-400">#{r.posId}</td>
                    <td className="px-3 py-3 font-bold">{r.symbol}</td>
                    <td className="px-3 py-3 font-mono">{fmt6(r.borrowAmount, 2)}</td>
                    <td className="px-3 py-3 font-mono text-slate-300">${fmt6(r.entryUsdt, 2)}</td>
                    <td className="px-3 py-3 font-mono text-amber-400">${fmt6(r.lockedUsdc, 2)}</td>
                    <td className="px-3 py-3 font-mono">
                      {isProfit
                        ? <span className="text-emerald-400">+${fmt6(r.profitUsdt, 4)}</span>
                        : <span className="text-red-400">Loss</span>
                      }
                    </td>
                    <td className="px-3 py-3">
                      <span className={`text-xs px-2 py-0.5 rounded border font-semibold ${
                        r.outcome === 'liquidated'
                          ? 'text-red-400 bg-red-500/10 border-red-500/30'
                          : 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30'
                      }`}>
                        {r.outcome === 'liquidated' ? 'Liquidated' : 'Closed'}
                      </span>
                    </td>
                    <td className="px-3 py-3">
                      <span className={`text-xs px-2 py-0.5 rounded border ${cls}`}>{label}</span>
                    </td>
                    <td className="px-3 py-3 text-xs text-slate-400 font-mono tabular-nums whitespace-nowrap">
                      {r.timestamp.toLocaleString([], { month: 'short', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                    </td>
                    <td className="px-3 py-3">
                      <a href={explorerTx(r.txHash)} target="_blank" rel="noopener noreferrer"
                        className="text-xs text-blue-400 hover:text-blue-300 font-mono transition">
                        {r.txHash.slice(0, 8)}…
                      </a>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
