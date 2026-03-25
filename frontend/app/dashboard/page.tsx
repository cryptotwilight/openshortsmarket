'use client';
import { useState, useEffect, useCallback } from 'react';
import { ethers } from 'ethers';
import { useWallet }     from '../../src/lib/wallet/WalletContext';
import { useContracts, fmt6, parse6 } from '../../src/lib/contracts/useContracts';
import { usePrices }     from '../../src/lib/oracle/usePrices';
import { useProtocolEvents } from '../../src/lib/events/useProtocolEvents';
import { EventFeed }     from '../../src/lib/events/EventFeed';
import { TxButton }      from '../../src/components/TxButton';
import { CmcPriceTicker } from '../../src/lib/cmc/CmcPriceTicker';
import { CONTRACTS, SUPPORTED_TOKENS } from '../../src/lib/contracts/addresses';
import { useTradingHistory } from '../../src/lib/trading/useTradingHistory';
import { TradingHistory }    from '../../src/lib/trading/TradingHistory';

interface Position {
  posId:        number;
  user:         string;
  borrowToken:  string;
  borrowAmount: bigint;
  lockedUsdc:   bigint;
  heldUsdt:     bigint;
  isActive:     boolean;
  isVault:      boolean;
  tpPrice:      bigint;
  slPrice:      bigint;
  symbol:       string;
}

// For a short: profit when price falls. TP is below entry, SL is above entry.
const TP_SPREAD = 0.80;   // 20% below current price
const SL_SPREAD = 1.20;   // 20% above current price

export default function Dashboard() {
  const { address, isConnected }      = useWallet();
  const { shortMarket, automationVault, getERC20, hasSigner } = useContracts();
  const { prices, loading: pricesLoading, refresh: refreshPrices } = usePrices();
  const { events, clearEvents }       = useProtocolEvents();
  const { history: tradeHistory, loading: historyLoading } = useTradingHistory();

  // Form state
  const [collateral,    setCollateral]    = useState('');
  const [borrowToken,   setBorrowToken]   = useState(CONTRACTS.SHIB);
  const [borrowAmount,  setBorrowAmount]  = useState('');
  const [lockCollateral, setLockCollateral] = useState(true);  // default: lock as collateral
  const [preCreditClose, setPreCreditClose] = useState(false); // pre-credit for close cost
  const [tpPrice,       setTpPrice]       = useState('');
  const [slPrice,       setSlPrice]       = useState('');
  const [tpError,       setTpError]       = useState('');
  const [slError,       setSlError]       = useState('');

  // On-chain state
  const [deposited,     setDeposited]     = useState<bigint>(0n);
  const [capacity,      setCapacity]      = useState<bigint>(0n);
  const [walletUsdc,    setWalletUsdc]    = useState<bigint>(0n);
  const [positions,     setPositions]     = useState<Position[]>([]);
  const [loading,       setLoading]       = useState(false);

  const selectedToken  = SUPPORTED_TOKENS.find(t => t.address === borrowToken) ?? SUPPORTED_TOKENS[0];
  const currentPrice   = (prices as unknown as Record<string, number>)[selectedToken.symbol] ?? 0;

  // Collateral = 125% of borrow value at current price (read-only, computed)
  const COLLATERAL_RATIO = 1.25;
  const borrowVal        = parseFloat(borrowAmount || '0') * currentPrice; // in USD
  const lockedUsdc       = borrowVal > 0 ? (borrowVal * COLLATERAL_RATIO).toFixed(6) : '';
  const lockedUsdcBigInt = lockedUsdc ? parse6(lockedUsdc) : 0n;
  // Total USDC reserved across all active positions (vault + direct)
  const totalLocked = positions.reduce((acc, p) => acc + p.lockedUsdc, 0n);

  // Available collateral = deposited − all reserved positions
  // Vault positions reserve from the vault's sub-deposit (funded from wallet on open),
  // but we unify the view here so the user sees $1000 − reserved = available.
  const netAvailable = deposited >= totalLocked ? deposited - totalLocked : 0n;
  const hasCapacity  = lockedUsdcBigInt === 0n || lockedUsdcBigInt <= netAvailable;

  const tokenSymbol = useCallback((addr: string) =>
    SUPPORTED_TOKENS.find(t => t.address.toLowerCase() === addr.toLowerCase())?.symbol ?? addr.slice(0,8),
  []);

  // Auto-fill TP/SL at 20% spread whenever borrow token or price changes
  useEffect(() => {
    if (currentPrice > 0) {
      const tp = (currentPrice * TP_SPREAD).toFixed(8);
      const sl = (currentPrice * SL_SPREAD).toFixed(8);
      setTpPrice(tp);
      setSlPrice(sl);
      setTpError('');
      setSlError('');
    }
  }, [borrowToken, currentPrice]);

  // Validate TP/SL on every change
  const validateTp = (val: string) => {
    const n = parseFloat(val);
    if (isNaN(n)) { setTpError('Enter a valid number'); return; }
    if (n <= 0)   { setTpError('Must be > 0'); return; }
    if (currentPrice > 0 && n >= currentPrice) {
      setTpError(`Must be below current price ($${currentPrice.toFixed(6)})`);
      return;
    }
    if (slPrice && n >= parseFloat(slPrice)) {
      setTpError('Take profit must be below stop loss');
      return;
    }
    setTpError('');
  };

  const validateSl = (val: string) => {
    const n = parseFloat(val);
    if (isNaN(n)) { setSlError('Enter a valid number'); return; }
    if (n <= 0)   { setSlError('Must be > 0'); return; }
    if (currentPrice > 0 && n <= currentPrice) {
      setSlError(`Must be above current price ($${currentPrice.toFixed(6)})`);
      return;
    }
    if (tpPrice && n <= parseFloat(tpPrice)) {
      setSlError('Stop loss must be above take profit');
      return;
    }
    setSlError('');
  };

  const handleTpChange = (val: string) => {
    setTpPrice(val);
    validateTp(val);
  };

  const handleSlChange = (val: string) => {
    setSlPrice(val);
    validateSl(val);
  };

  const loadPositions = useCallback(async () => {
    if (!address) return;
    setLoading(true);
    try {
      const next = Number(await shortMarket.nextPositionId());
      const all: Position[] = [];
      for (let i = 0; i < next; i++) {
        const p = await shortMarket.positions(i);
        if (p.user.toLowerCase() !== address.toLowerCase() &&
            p.user.toLowerCase() !== (await automationVault.getAddress()).toLowerCase()) continue;
        if (!p.isActive) continue;

        let isVault = false; let tpP = 0n; let slP = 0n;
        try {
          const rule = await automationVault.rules(i);
          if (rule.user.toLowerCase() === address.toLowerCase()) {
            isVault = true; tpP = rule.tpPrice; slP = rule.slPrice;
          }
        } catch { /* no rule */ }

        all.push({
          posId: i, user: p.user, borrowToken: p.borrowToken,
          borrowAmount: p.borrowAmount, lockedUsdc: p.lockedUsdc,
          heldUsdt: p.heldUsdt, isActive: p.isActive,
          isVault, tpPrice: tpP, slPrice: slP,
          symbol: tokenSymbol(p.borrowToken),
        });
      }
      setPositions(all);
    } catch { /* ignore */ } finally { setLoading(false); }
  }, [address, shortMarket, automationVault, tokenSymbol]);

  const loadBalances = useCallback(async () => {
    if (!address) return;
    try {
      const [dep, cap, walBal] = await Promise.all([
        shortMarket.usdcDeposits(address),
        shortMarket.getAvailableCapacity(address),
        getERC20(CONTRACTS.USDC).balanceOf(address),
      ]);
      setDeposited(dep);
      setCapacity(cap);
      setWalletUsdc(walBal);
    } catch { /* ignore */ }
  }, [address, shortMarket, getERC20]);

  useEffect(() => {
    loadBalances();
    loadPositions();
    const id = setInterval(() => { loadBalances(); loadPositions(); }, 15_000);
    return () => clearInterval(id);
  }, [loadBalances, loadPositions]);

  useEffect(() => { if (events.length > 0) { loadBalances(); loadPositions(); } }, [events, loadBalances, loadPositions]);

  const calcPnl = (pos: Position): { pnl: number; risk: number; isLiquidatable: boolean } => {
    const tokenPrice  = (prices as unknown as Record<string, number>)[pos.symbol] ?? 0;
    const price6dec   = BigInt(Math.round(tokenPrice * 1e6));
    // Mirror contract logic: currentDebt = borrowAmount * tokenPrice / usdtPrice (both 6-dec)
    const currentDebt = price6dec > 0n ? (pos.borrowAmount * price6dec) / 1_000_000n : 0n;
    const totalAssets = pos.heldUsdt + pos.lockedUsdc;
    const debtUsdt    = (Number(pos.borrowAmount) / 1e6) * tokenPrice;
    const heldUsdt    = Number(pos.heldUsdt) / 1e6;
    const collUsdc    = Number(pos.lockedUsdc) / 1e6;
    const pnl         = heldUsdt - debtUsdt;
    const risk        = collUsdc > 0 ? Math.abs(Math.min(pnl, 0)) / collUsdc : 0;
    return { pnl, risk, isLiquidatable: currentDebt >= totalAssets && totalAssets > 0n };
  };

  // ── Tx handlers ──────────────────────────────────────────────

  const handleDeposit = async () => {
    const amt  = parse6(collateral);
    const usdc = getERC20(CONTRACTS.USDC);
    const tx1  = await usdc.approve(await shortMarket.getAddress(), amt);
    await tx1.wait();
    const tx2  = await shortMarket.depositCollateral(amt);
    await tx2.wait();
    setCollateral('');
    await loadBalances();
  };

  const handleOpenShort = async () => {
    const bAmt = parse6(borrowAmount);
    const tp   = parse6(tpPrice || '0');
    const sl   = parse6(slPrice || '0');

    if (lockCollateral) {
      // Collateral-locked + TP/SL automation flow via AutomationVault.
      // The vault holds the collateral on the user's behalf in ShortMarket.
      // Requires wallet approval of lockedUsdcBigInt; those funds become
      // the user's reserved collateral tracked in Reserved / Available above.
      const usdc = getERC20(CONTRACTS.USDC);
      const tx1  = await usdc.approve(await automationVault.getAddress(), lockedUsdcBigInt);
      await tx1.wait();
      const tx2  = await automationVault.openShortWithRules(borrowToken, bAmt, lockedUsdcBigInt, tp, sl);
      await tx2.wait();
    } else {
      // No-lock: borrow tokens go to wallet; user manages position manually
      const tx = await shortMarket.openShort(borrowToken, bAmt, 0n);
      await tx.wait();
    }
    setBorrowAmount('');
    await loadPositions();
  };

  const handleClose = async (posId: number) => {
    const tx = await shortMarket.closeShort(posId);
    await tx.wait();
    await loadPositions();
  };

  const handleTriggerAutomation = async (posId: number) => {
    const tx = await automationVault.triggerAutomation(posId);
    await tx.wait();
    await loadPositions();
  };

  const handleLiquidate = async (posId: number) => {
    const tx = await shortMarket.liquidatePosition(posId);
    await tx.wait();
    await loadPositions();
  };

  const canOpenShort = isConnected && !!borrowAmount && currentPrice > 0
    && (lockCollateral ? (!!lockedUsdc && hasCapacity && !tpError && !slError && parseFloat(tpPrice) > 0 && parseFloat(slPrice) > 0) : true);

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Header — collateral state */}
      <div className="flex flex-wrap justify-between items-center gap-4">
        <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-indigo-400">
          Shortsboard
        </h1>
        <div className="flex gap-3 flex-wrap text-sm items-center">
          {/* Collateral = deposited into ShortMarket. Available = deposited − all locked positions. */}
          <div className="glass-card px-4 py-2 text-slate-300" title="Total USDC deposited as collateral">
            <div className="text-xs text-slate-500 mb-0.5">Collateral</div>
            <span className="text-white font-bold text-base">${fmt6(deposited, 2)}</span>
          </div>
          <div className="glass-card px-4 py-2 text-slate-300"
            title="Collateral reserved by open positions (125% of position value)">
            <div className="text-xs text-slate-500 mb-0.5">Reserved</div>
            <span className="text-amber-400 font-bold text-base">${fmt6(totalLocked, 2)}</span>
          </div>
          <div className="glass-card px-4 py-2 text-slate-300"
            title="Collateral available to open new positions">
            <div className="text-xs text-slate-500 mb-0.5">Available</div>
            <span className={`font-bold text-base ${deposited >= totalLocked ? 'text-emerald-400' : 'text-red-400'}`}>
              ${fmt6(deposited >= totalLocked ? deposited - totalLocked : 0n, 2)}
            </span>
          </div>
          <button onClick={refreshPrices}
            className="glass-card px-3 py-2 text-slate-400 hover:text-white transition text-xs"
            title="Refresh oracle prices">
            {prices.lastUpdated
              ? `Oracle ${prices.lastUpdated.toLocaleTimeString()} ↻`
              : 'Oracle: loading…'}
          </button>
        </div>
      </div>

      {!isConnected && (
        <div className="glass-card p-6 text-center text-slate-400 border border-yellow-500/20 bg-yellow-500/5">
          Connect your wallet to interact with the protocol.
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Deposit Collateral */}
        <section className="glass-card p-8">
          <h2 className="text-xl font-bold mb-1 text-slate-100">Deposit Collateral (USDC)</h2>
          <p className="text-xs text-slate-400 mb-4">
            Wallet balance: <span className="text-white">${fmt6(walletUsdc, 2)} USDC</span>
          </p>
          <div className="flex gap-4 mb-4">
            <input type="number" placeholder="Amount in USDC" suppressHydrationWarning className="input-field"
              value={collateral} onChange={e => setCollateral(e.target.value)} />
            <TxButton label="Deposit" pendingLabel="Depositing…"
              onClick={handleDeposit} disabled={!isConnected || !collateral}
              className="whitespace-nowrap" />
          </div>
          <p className="text-xs text-slate-400">
            One deposit backs multiple isolated short positions simultaneously.
          </p>
          <CmcPriceTicker />
        </section>

        {/* Open Short */}
        <section className="glass-card p-8">
          <h2 className="text-xl font-bold mb-4 text-violet-400">Open Short Position</h2>
          <div className="space-y-4">

            {/* Token selector + live price */}
            <div className="flex gap-4 items-end">
              <div className="w-1/3">
                <label className="text-xs text-slate-400 mb-1 block">Token</label>
                <select suppressHydrationWarning className="input-field w-full" value={borrowToken}
                  onChange={e => setBorrowToken(e.target.value)}>
                  {SUPPORTED_TOKENS.map(t => (
                    <option key={t.address} value={t.address}>{t.symbol}</option>
                  ))}
                </select>
              </div>
              <div className="flex-1 glass-card px-4 py-3 rounded-xl">
                <div className="text-xs text-slate-400 mb-0.5">Current Price</div>
                <div className="flex items-center gap-2">
                  {pricesLoading
                    ? <span className="text-slate-500 text-sm">Loading…</span>
                    : <span className="text-emerald-400 font-bold font-mono text-lg">
                        ${currentPrice > 0 ? currentPrice.toFixed(currentPrice < 0.01 ? 8 : 4) : '—'}
                      </span>
                  }
                  <span className="text-xs text-slate-500">(live · 30s)</span>
                </div>
              </div>
            </div>

            {/* Borrow amount */}
            <div>
              <label className="text-xs text-slate-400 mb-1 block">Borrow Amount ({selectedToken.symbol})</label>
              <input type="number" placeholder="e.g. 10000" suppressHydrationWarning className="input-field w-full"
                value={borrowAmount} onChange={e => setBorrowAmount(e.target.value)} />
              {borrowAmount && currentPrice > 0 && (
                <p className="text-xs text-slate-400 mt-1">
                  ≈ ${(parseFloat(borrowAmount) * currentPrice).toFixed(2)} at current price
                </p>
              )}
            </div>

            {/* Lock Collateral toggle */}
            <div className="flex items-start gap-3 bg-slate-800/40 rounded-lg p-3">
              <input type="checkbox" id="lockCollateral" suppressHydrationWarning
                checked={lockCollateral}
                onChange={e => setLockCollateral(e.target.checked)}
                className="mt-0.5 accent-violet-500 w-4 h-4 cursor-pointer"
              />
              <div>
                <label htmlFor="lockCollateral" className="text-sm font-semibold text-slate-200 cursor-pointer">
                  Lock USDC as Collateral
                </label>
                <p className="text-xs text-slate-400 mt-0.5">
                  {lockCollateral
                    ? 'USDC is locked to back this position. AutomationVault auto-closes at TP/SL.'
                    : 'Borrowed tokens go to your wallet. You manage the position manually.'}
                </p>
              </div>
            </div>

            {/* Collateral — auto-calculated at 125%, read-only */}
            {lockCollateral && (
              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="text-xs text-slate-400">Required Collateral (125% of position value)</label>
                  <span className={`text-xs font-semibold ${hasCapacity ? 'text-emerald-400' : 'text-red-400'}`}>
                    Available: ${fmt6(netAvailable, 2)} USDC
                  </span>
                </div>
                <div className={`input-field w-full flex items-center justify-between bg-slate-800/60 cursor-default select-none
                  ${!hasCapacity ? 'border-red-500/50' : lockedUsdc ? 'border-emerald-500/30' : ''}`}>
                  <span className={lockedUsdc ? 'text-white font-mono' : 'text-slate-500'}>
                    {lockedUsdc ? `$${parseFloat(lockedUsdc).toFixed(4)} USDC` : 'Enter borrow amount first'}
                  </span>
                  {lockedUsdc && (
                    <span className="text-xs text-slate-400">
                      = {(parseFloat(borrowAmount || '0') * COLLATERAL_RATIO).toLocaleString()} {selectedToken.symbol} equivalent
                    </span>
                  )}
                </div>
                {!hasCapacity && (
                  <p className="text-xs text-red-400 mt-1">
                    Insufficient collateral. Max borrow ≈ {currentPrice > 0 ? (Number(netAvailable) / 1e6 / currentPrice / COLLATERAL_RATIO).toFixed(0) : '—'} {selectedToken.symbol}
                  </p>
                )}
              </div>
            )}

            {/* No-lock warning */}
            {!lockCollateral && (
              <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-3 space-y-1.5">
                <p className="text-xs text-yellow-300 font-semibold">⚠ No Collateral Mode</p>
                <p className="text-xs text-yellow-200/80">
                  Borrowed {selectedToken.symbol} tokens will be sent directly to your connected wallet.
                  You are responsible for swapping them to protect your position.
                </p>
                <p className="text-xs text-yellow-200/80">
                  If you do not manually close the position before the TP or SL price is reached,
                  your deposited USDC collateral will be used to cover any losses.
                </p>
              </div>
            )}

            {/* TP / SL — auto-filled at 20% spread, validated */}
            <div className="pt-4 border-t border-slate-700/50">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold text-slate-200">
                  Somnia Reactivity — TP / SL
                </h3>
                <span className="text-xs text-violet-400 bg-violet-500/10 px-2 py-0.5 rounded">
                  Auto-set ±20%
                </span>
              </div>
              <p className="text-xs text-slate-400 mb-3">
                For a short: take profit when price drops, stop loss when price rises.
                Auto-filled at ±20% of current price — adjust freely within valid range.
              </p>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs text-emerald-400 mb-1 block">
                    Take Profit ($) — must be &lt; ${currentPrice > 0 ? currentPrice.toFixed(currentPrice < 0.01 ? 8 : 4) : '…'}
                  </label>
                  <input type="number" suppressHydrationWarning
                    className={`input-field w-full ${tpError ? 'border-red-500/50' : 'border-emerald-500/30'}`}
                    value={tpPrice}
                    onChange={e => handleTpChange(e.target.value)}
                    step="any"
                  />
                  {tpError && <p className="text-xs text-red-400 mt-1">{tpError}</p>}
                </div>
                <div>
                  <label className="text-xs text-red-400 mb-1 block">
                    Stop Loss ($) — must be &gt; ${currentPrice > 0 ? currentPrice.toFixed(currentPrice < 0.01 ? 8 : 4) : '…'}
                  </label>
                  <input type="number" suppressHydrationWarning
                    className={`input-field w-full ${slError ? 'border-red-500/50' : 'border-red-500/30'}`}
                    value={slPrice}
                    onChange={e => handleSlChange(e.target.value)}
                    step="any"
                  />
                  {slError && <p className="text-xs text-red-400 mt-1">{slError}</p>}
                </div>
              </div>
              {lockCollateral && (
                <p className="text-xs text-violet-300 mt-2">
                  Position auto-closes via AutomationVault when TP or SL is hit.
                </p>
              )}

              {/* Pre-credit close option */}
              {lockCollateral && borrowAmount && currentPrice > 0 && (
                <div className="mt-3 flex items-start gap-3 bg-slate-800/40 rounded-lg p-3">
                  <input type="checkbox" id="preCreditClose" suppressHydrationWarning
                    checked={preCreditClose}
                    onChange={e => setPreCreditClose(e.target.checked)}
                    className="mt-0.5 accent-emerald-500 w-4 h-4 cursor-pointer"
                  />
                  <div>
                    <label htmlFor="preCreditClose" className="text-xs font-semibold text-slate-200 cursor-pointer">
                      Pre-credit close cost (${(parseFloat(borrowAmount || '0') * parseFloat(tpPrice || '0')).toFixed(4)} USDC at TP)
                    </label>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Deposit additional USDC to cover the buy-back cost at TP so your locked collateral is not used when closing.
                      Required: ≈${(parseFloat(borrowAmount || '0') * currentPrice).toFixed(4)} USDC at current price.
                    </p>
                  </div>
                </div>
              )}
            </div>

            <TxButton label="Execute Short Swap" pendingLabel="Opening…"
              onClick={handleOpenShort}
              disabled={!canOpenShort}
              className="w-full mt-2 py-3 rounded-xl font-bold bg-gradient-to-r from-violet-500 to-fuchsia-500" />
          </div>
        </section>
      </div>

      {/* Positions table */}
      <section className="glass-card p-8">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-bold text-slate-100">Your Active Open Shorts</h2>
          {loading && <span className="text-xs text-slate-400">Refreshing…</span>}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-300">
            <thead className="text-xs text-slate-400 uppercase bg-slate-800/50">
              <tr>
                <th className="px-4 py-3 rounded-tl-lg">ID</th>
                <th className="px-4 py-3">Token</th>
                <th className="px-4 py-3">Borrowed</th>
                <th className="px-4 py-3">Held USDT</th>
                <th className="px-4 py-3">Locked USDC</th>
                <th className="px-4 py-3">Current Price</th>
                <th className="px-4 py-3">PnL</th>
                <th className="px-4 py-3">TP / SL</th>
                <th className="px-4 py-3 text-right rounded-tr-lg">Action</th>
              </tr>
            </thead>
            <tbody>
              {positions.length === 0 && (
                <tr><td colSpan={9} className="px-4 py-8 text-center text-slate-500">
                  {isConnected ? 'No active positions.' : 'Connect wallet to view positions.'}
                </td></tr>
              )}
              {positions.map(pos => {
                const { pnl, risk, isLiquidatable } = calcPnl(pos);
                const canAutomate   = pos.isVault && pos.tpPrice > 0n;
                const livePrice     = (prices as unknown as Record<string, number>)[pos.symbol] ?? 0;
                return (
                  <tr key={pos.posId} className="border-b border-slate-700/50 hover:bg-slate-800/20 transition-colors">
                    <td className="px-4 py-4 font-bold text-white">#{pos.posId}</td>
                    <td className="px-4 py-4 font-bold">{pos.symbol}</td>
                    <td className="px-4 py-4">{fmt6(pos.borrowAmount)}</td>
                    <td className="px-4 py-4 text-emerald-400">${fmt6(pos.heldUsdt, 2)}</td>
                    <td className="px-4 py-4">${fmt6(pos.lockedUsdc, 2)}</td>
                    <td className="px-4 py-4 font-mono text-blue-300">
                      ${livePrice > 0 ? livePrice.toFixed(livePrice < 0.01 ? 8 : 4) : '—'}
                    </td>
                    <td className={`px-4 py-4 font-bold ${pnl >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                      {pnl >= 0 ? '+' : ''}{pnl.toFixed(4)} USDT
                      {risk > 0.8 && <span className="ml-1 text-xs text-red-500">[HIGH RISK]</span>}
                    </td>
                    <td className="px-4 py-4 text-xs">
                      {pos.tpPrice > 0n ? (
                        <>
                          <span className="text-emerald-400">${fmt6(pos.tpPrice, 8)}</span>
                          {' / '}
                          <span className="text-red-400">${fmt6(pos.slPrice, 8)}</span>
                        </>
                      ) : <span className="text-slate-600">—</span>}
                    </td>
                    <td className="px-4 py-4 text-right">
                      <div className="flex flex-col items-end gap-1">
                        {canAutomate && (
                          <TxButton
                            label="Trigger TP/SL"
                            pendingLabel="Triggering…"
                            onClick={() => handleTriggerAutomation(pos.posId)}
                            disabled={!isConnected}
                            className="text-xs bg-violet-500/20 text-violet-300 border-violet-500/30 hover:bg-violet-500/30 px-3 py-1.5 w-full"
                          />
                        )}
                        {!pos.isVault && (
                          <TxButton
                            label="Close"
                            pendingLabel="Closing…"
                            onClick={() => handleClose(pos.posId)}
                            disabled={!isConnected}
                            className="text-xs bg-red-500/20 text-red-300 border-red-500/30 hover:bg-red-500/30 px-3 py-1.5 w-full"
                          />
                        )}
                        {isLiquidatable ? (
                          <TxButton
                            label="Liquidate"
                            pendingLabel="Liquidating…"
                            onClick={() => handleLiquidate(pos.posId)}
                            disabled={!isConnected}
                            className="text-xs bg-orange-500/20 text-orange-300 border-orange-500/30 hover:bg-orange-500/30 px-3 py-1.5 w-full"
                          />
                        ) : (
                          <span className="text-xs text-slate-600 px-2 py-1.5 text-right block" title="Position is healthy — debt &lt; total assets">
                            Healthy
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <TradingHistory history={tradeHistory} loading={historyLoading} />

      {isConnected && (
        <div>
          <h3 className="text-sm font-semibold text-slate-400 mb-2">Recent Events (last 5 min)</h3>
          <EventFeed events={events} onClear={clearEvents} />
        </div>
      )}
    </div>
  );
}
