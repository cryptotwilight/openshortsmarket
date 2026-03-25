'use client';
import { useState, useEffect, useCallback } from 'react';
import { useWallet } from '../../src/lib/wallet/WalletContext';
import { useContracts, fmt6, parse6 } from '../../src/lib/contracts/useContracts';
import { usePrices } from '../../src/lib/oracle/usePrices';
import { useProtocolEvents } from '../../src/lib/events/useProtocolEvents';
import { EventFeed } from '../../src/lib/events/EventFeed';
import { TxButton } from '../../src/components/TxButton';
import { CONTRACTS, SUPPORTED_TOKENS } from '../../src/lib/contracts/addresses';

interface PoolStats {
  symbol:        string;
  address:       string;
  totalDeposits: bigint;
  totalBorrowed: bigint;
  userDeposit:   bigint;
  available:     bigint;
  utilisation:   number; // 0–1
}

const POOL_TOKENS = SUPPORTED_TOKENS.filter(t => t.symbol === 'SHIB' || t.symbol === 'WETH');

export default function Invest() {
  const { address, isConnected }    = useWallet();
  const { poolManager, getERC20 }   = useContracts();
  const { prices }                  = usePrices();
  const { events, clearEvents }     = useProtocolEvents();

  const [pools,   setPools]   = useState<PoolStats[]>([]);
  const [amounts, setAmounts] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  const loadPools = useCallback(async () => {
    setLoading(true);
    try {
      const stats: PoolStats[] = await Promise.all(
        POOL_TOKENS.map(async t => {
          const [td, tb, ud] = await Promise.all([
            poolManager.totalDeposits(t.address),
            poolManager.totalBorrowed(t.address),
            address ? poolManager.userDeposits(t.address, address) : Promise.resolve(0n),
          ]);
          const tdB = BigInt(String(td)); const tbB = BigInt(String(tb));
          const available: bigint = tdB > tbB ? tdB - tbB : 0n;
          const utilisation  = td > 0n ? Number(tb) / Number(td) : 0;
          return { symbol: t.symbol, address: t.address, totalDeposits: td, totalBorrowed: tb, userDeposit: ud, available, utilisation };
        })
      );
      setPools(stats);
    } catch { /* ignore */ } finally { setLoading(false); }
  }, [address, poolManager]);

  useEffect(() => {
    loadPools();
    const id = setInterval(loadPools, 15_000);
    return () => clearInterval(id);
  }, [loadPools]);

  useEffect(() => { if (events.length > 0) loadPools(); }, [events, loadPools]);

  const handleSupply = async (token: string) => {
    const amt  = parse6(amounts[token] ?? '');
    const erc  = getERC20(token);
    const tx1  = await erc.approve(await poolManager.getAddress(), amt);
    await tx1.wait();
    const tx2  = await poolManager.deposit(token, amt);
    await tx2.wait();
    setAmounts(a => ({ ...a, [token]: '' }));
    await loadPools();
  };

  const handleWithdraw = async (token: string) => {
    const amt = parse6(amounts[token] ?? '');
    const tx  = await poolManager.withdraw(token, amt);
    await tx.wait();
    setAmounts(a => ({ ...a, [token]: '' }));
    await loadPools();
  };

  // Compute estimated APY from utilisation (simple model: APY = utilisation * 25%)
  const apy = (util: number) => (util * 25).toFixed(1);

  const COLORS: Record<string, { border: string; text: string; grad: string }> = {
    SHIB: { border: 'border-t-emerald-500', text: 'text-emerald-400', grad: 'from-emerald-500 to-teal-500' },
    WETH: { border: 'border-t-blue-500',    text: 'text-blue-400',    grad: 'from-blue-500 to-indigo-500'  },
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-wrap justify-between items-center gap-4">
        <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-emerald-400 to-teal-400">
          Liquidity Pools
        </h1>
        {loading && <span className="text-xs text-slate-400">Refreshing…</span>}
      </div>

      <p className="text-slate-400 text-sm">
        Supply assets to earn yield from borrower fees and liquidation profits. Funds are lent to short sellers and returned with interest on position close.
      </p>

      {!isConnected && (
        <div className="glass-card p-4 text-center text-slate-400 border border-yellow-500/20 bg-yellow-500/5 text-sm">
          Connect your wallet to supply or withdraw liquidity.
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {(pools.length > 0 ? pools : POOL_TOKENS.map(t => ({
          symbol: t.symbol, address: t.address,
          totalDeposits: 0n, totalBorrowed: 0n, userDeposit: 0n, available: 0n, utilisation: 0,
        }))).map(pool => {
          const c   = COLORS[pool.symbol] ?? COLORS.WETH;
          const usd = (prices as unknown as Record<string, number>)[pool.symbol] ?? 0;
          const tvlUsd = (Number(pool.totalDeposits) / 1e6) * usd;

          return (
            <section key={pool.address} className={`glass-card p-8 border-t-4 ${c.border}`}>
              <div className="flex justify-between items-start mb-6">
                <div>
                  <h2 className="text-2xl font-bold text-white">{pool.symbol} Pool</h2>
                  <p className="text-xs text-slate-400 font-mono mt-1">{pool.address.slice(0,10)}…</p>
                </div>
                <div className="text-right">
                  <div className={`font-bold text-xl ${c.text}`}>{apy(pool.utilisation)}% APY</div>
                  <p className="text-xs text-slate-400">{(pool.utilisation * 100).toFixed(1)}% utilised</p>
                </div>
              </div>

              {/* Stats */}
              <div className="grid grid-cols-2 gap-3 mb-6 text-sm">
                <div className="bg-slate-800/40 rounded-lg p-3">
                  <p className="text-slate-400 text-xs mb-1">Total Supplied</p>
                  <p className="font-bold text-white">{fmt6(pool.totalDeposits, 2)} {pool.symbol}</p>
                  <p className="text-xs text-slate-500">${tvlUsd.toFixed(2)}</p>
                </div>
                <div className="bg-slate-800/40 rounded-lg p-3">
                  <p className="text-slate-400 text-xs mb-1">Available Liquidity</p>
                  <p className="font-bold text-emerald-400">{fmt6(pool.available, 2)} {pool.symbol}</p>
                </div>
                <div className="bg-slate-800/40 rounded-lg p-3">
                  <p className="text-slate-400 text-xs mb-1">Total Borrowed</p>
                  <p className="font-bold text-orange-400">{fmt6(pool.totalBorrowed, 2)} {pool.symbol}</p>
                </div>
                <div className="bg-slate-800/40 rounded-lg p-3">
                  <p className="text-slate-400 text-xs mb-1">Your Position</p>
                  <p className={`font-bold ${c.text}`}>{fmt6(pool.userDeposit, 2)} {pool.symbol}</p>
                </div>
              </div>

              {/* Utilisation bar */}
              <div className="mb-6">
                <div className="h-1.5 bg-slate-700 rounded-full overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-emerald-500 to-orange-500 rounded-full transition-all"
                    style={{ width: `${Math.min(pool.utilisation * 100, 100)}%` }} />
                </div>
              </div>

              {/* Actions */}
              <div className="flex gap-3">
                <input
                  type="number"
                  placeholder={`Amount (${pool.symbol})`}
                  suppressHydrationWarning className="input-field flex-1"
                  value={amounts[pool.address] ?? ''}
                  onChange={e => setAmounts(a => ({ ...a, [pool.address]: e.target.value }))}
                />
                <TxButton
                  label="Supply"
                  pendingLabel="Supplying…"
                  onClick={() => handleSupply(pool.address)}
                  disabled={!isConnected || !amounts[pool.address]}
                  className={`bg-gradient-to-r ${c.grad} whitespace-nowrap`}
                />
                <TxButton
                  label="Withdraw"
                  pendingLabel="Withdrawing…"
                  onClick={() => handleWithdraw(pool.address)}
                  disabled={!isConnected || !amounts[pool.address] || pool.userDeposit === 0n}
                  className="bg-slate-700 hover:bg-slate-600 whitespace-nowrap"
                />
              </div>
            </section>
          );
        })}
      </div>

      <EventFeed events={events} onClear={clearEvents} />
    </div>
  );
}
