'use client';
import { useState, useEffect, useCallback } from 'react';
import { useWallet } from '../../src/lib/wallet/WalletContext';
import { useContracts, fmt6, parse6 } from '../../src/lib/contracts/useContracts';
import { useProtocolEvents } from '../../src/lib/events/useProtocolEvents';
import { EventFeed } from '../../src/lib/events/EventFeed';
import { TxButton } from '../../src/components/TxButton';
import { CONTRACTS, SUPPORTED_TOKENS, explorerAddr, explorerTx, SOMNIA_EXPLORER } from '../../src/lib/contracts/addresses';

interface OraclePrice {
  symbol:      string;
  address:     string;
  price:       bigint;
  diaKey:      string;      // '' if no DIA feed configured
  diaRaw:      bigint;      // 0 if DIA feed unavailable / not set
}

export default function Admin() {
  const { isConnected }          = useWallet();
  const { oracle, poolManager, shortMarket } = useContracts();
  const { events, clearEvents }  = useProtocolEvents();

  const [oraclePrices, setOraclePrices] = useState<OraclePrice[]>([]);
  const [newPrices,    setNewPrices]    = useState<Record<string, string>>({});
  const [poolStats,    setPoolStats]    = useState<{ symbol: string; deposits: bigint; borrowed: bigint }[]>([]);
  const [shortCount,   setShortCount]  = useState<number>(0);
  const [loading,      setLoading]     = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [prices, pools, nextId] = await Promise.all([
        Promise.all(
          SUPPORTED_TOKENS.map(async t => {
            const [price, diaKey] = await Promise.all([
              oracle.getPrice(t.address) as Promise<bigint>,
              oracle.diaKeys(t.address)  as Promise<string>,
            ]);
            let diaRaw = 0n;
            if (diaKey) {
              try { [diaRaw] = await oracle.getDIARaw(diaKey) as [bigint, bigint]; } catch { /* ok */ }
            }
            return { symbol: t.symbol, address: t.address, price, diaKey, diaRaw };
          })
        ),
        Promise.all(
          SUPPORTED_TOKENS.map(async t => ({
            symbol: t.symbol,
            deposits: await poolManager.totalDeposits(t.address) as bigint,
            borrowed: await poolManager.totalBorrowed(t.address) as bigint,
          }))
        ),
        shortMarket.nextPositionId(),
      ]);
      setOraclePrices(prices);
      setPoolStats(pools);
      setShortCount(Number(nextId));
    } catch { /* ignore */ } finally { setLoading(false); }
  }, [oracle, poolManager, shortMarket]);

  useEffect(() => {
    loadData();
    const id = setInterval(loadData, 15_000);
    return () => clearInterval(id);
  }, [loadData]);

  useEffect(() => { if (events.length > 0) loadData(); }, [events, loadData]);

  const handleUpdatePrice = async (tokenAddr: string) => {
    const price = parse6(newPrices[tokenAddr] ?? '');
    const tx    = await oracle.updatePrice(tokenAddr, price);
    await tx.wait();
    setNewPrices(p => ({ ...p, [tokenAddr]: '' }));
    await loadData();
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-wrap justify-between items-center gap-4">
        <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-orange-400 to-red-400">
          Admin Console
        </h1>
        {loading && <span className="text-xs text-slate-400">Refreshing…</span>}
      </div>

      <p className="text-slate-400 text-sm">
        Monitor protocol health, update oracle prices, and observe Somnia Reactivity automation.
      </p>

      {!isConnected && (
        <div className="glass-card p-4 text-center text-slate-400 border border-yellow-500/20 bg-yellow-500/5 text-sm">
          Connect your wallet to update oracle prices.
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">

        {/* Oracle Prices */}
        <section className="glass-card p-8">
          <h2 className="text-xl font-bold mb-4 text-white">Oracle Prices</h2>
          <p className="text-xs text-slate-400 mb-1">
            <span className="text-white font-semibold">DIAOracleAdapter</span> at{' '}
            <a href={explorerAddr(CONTRACTS.ORACLE)} target="_blank" rel="noopener noreferrer"
              className="font-mono text-blue-400 hover:text-blue-300 transition">{CONTRACTS.ORACLE}</a>
            {' '}wraps DIA V2 testnet at{' '}
            <a href={explorerAddr('0x9206296Ea3aEE3E6bdC07F7AaeF14DfCf33d865D')} target="_blank" rel="noopener noreferrer"
              className="font-mono text-blue-400 hover:text-blue-300 transition">0x9206296Ea3aEE3E6bdC07F7AaeF14DfCf33d865D</a>.
            Supported DIA feeds: USDC/USD · USDT/USD. SHIB &amp; WETH use CoinGecko fallback via oracle-service.mjs.
          </p>
          <p className="text-xs text-slate-500 mb-4">Prices in 6-decimal format ($1.00 = 1,000,000). MAIR methodology · 0.5% deviation · 120s refresh.</p>
          <div className="space-y-4">
            {oraclePrices.map(op => {
              const usd = Number(op.price) / 1e6;
              const isDiaLive   = op.diaKey !== '' && op.diaRaw > 0n;
              const isDiaNoData = op.diaKey !== '' && op.diaRaw === 0n;
              return (
                <div key={op.address} className="bg-slate-800/40 rounded-lg p-4">
                  <div className="flex justify-between items-center mb-2">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-white">{op.symbol}</span>
                      {isDiaLive && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400 font-mono border border-emerald-500/30">
                          DIA · {op.diaKey}
                        </span>
                      )}
                      {isDiaNoData && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-yellow-500/20 text-yellow-400 font-mono border border-yellow-500/30">
                          DIA({op.diaKey})→fallback
                        </span>
                      )}
                      {!op.diaKey && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-700/60 text-slate-400 border border-slate-600/30">
                          CoinGecko fallback
                        </span>
                      )}
                    </div>
                    <span className="text-emerald-400 font-mono font-bold">${usd < 0.01 ? usd.toFixed(8) : usd.toFixed(6)}</span>
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      placeholder="New price ($)"
                      suppressHydrationWarning className="input-field flex-1 text-sm"
                      value={newPrices[op.address] ?? ''}
                      onChange={e => setNewPrices(p => ({ ...p, [op.address]: e.target.value }))}
                    />
                    <TxButton
                      label="Update"
                      pendingLabel="Updating…"
                      onClick={() => handleUpdatePrice(op.address)}
                      disabled={!isConnected || !newPrices[op.address]}
                      className="bg-gradient-to-r from-orange-500 to-red-500 whitespace-nowrap text-sm"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* System Monitoring */}
        <section className="glass-card p-8">
          <h2 className="text-xl font-bold mb-4 text-white">System Monitoring</h2>

          {/* Contract addresses */}
          <div className="space-y-2 mb-6">
            {Object.entries(CONTRACTS).map(([name, addr]) => (
              <div key={name} className="flex justify-between items-start text-xs border-b border-slate-700/30 pb-1.5 gap-2">
                <span className="text-slate-400 w-40 shrink-0">{name}</span>
                <a href={explorerAddr(addr)} target="_blank" rel="noopener noreferrer"
                  className="text-blue-400 hover:text-blue-300 font-mono transition break-all">
                  {addr}
                </a>
              </div>
            ))}
            <div className="flex justify-between items-start text-xs border-b border-slate-700/30 pb-1.5 gap-2">
              <span className="text-slate-400 w-40 shrink-0">DIA_ORACLE</span>
              <a href={explorerAddr('0x9206296Ea3aEE3E6bdC07F7AaeF14DfCf33d865D')} target="_blank" rel="noopener noreferrer"
                className="text-blue-400 hover:text-blue-300 font-mono transition break-all">
                0x9206296Ea3aEE3E6bdC07F7AaeF14DfCf33d865D
              </a>
            </div>
          </div>

          {/* Pool stats */}
          <h3 className="text-sm font-semibold text-slate-300 mb-3">Pool Liquidity</h3>
          <div className="space-y-3">
            {poolStats.map(ps => {
              const util = ps.deposits > 0n ? Number(ps.borrowed) / Number(ps.deposits) : 0;
              return (
                <div key={ps.symbol} className="bg-slate-800/40 rounded-lg p-3 text-sm">
                  <div className="flex justify-between mb-2">
                    <span className="font-bold text-white">{ps.symbol}</span>
                    <span className="text-slate-400">{(util * 100).toFixed(1)}% utilised</span>
                  </div>
                  <div className="flex justify-between text-xs text-slate-400 mb-2">
                    <span>Deposited: <span className="text-white">{fmt6(ps.deposits, 2)}</span></span>
                    <span>Borrowed: <span className="text-orange-400">{fmt6(ps.borrowed, 2)}</span></span>
                    <span>Free: <span className="text-emerald-400">{fmt6(ps.deposits > ps.borrowed ? ps.deposits - ps.borrowed : 0n, 2)}</span></span>
                  </div>
                  <div className="h-1 bg-slate-700 rounded-full overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-emerald-500 to-orange-500 rounded-full"
                      style={{ width: `${Math.min(util * 100, 100)}%` }} />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-4 flex justify-between items-center text-sm border-t border-slate-700/50 pt-4">
            <span className="text-slate-400">Total Shorts Created</span>
            <span className="text-white font-bold">{shortCount}</span>
          </div>

          <div className="mt-3 flex justify-between items-center text-sm">
            <span className="text-slate-400">Somnia Reactivity</span>
            <span className="text-emerald-400 font-bold flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse inline-block" />
              LiquidatorHandler active
            </span>
          </div>
        </section>
      </div>

      <EventFeed events={events} onClear={clearEvents} />
    </div>
  );
}
