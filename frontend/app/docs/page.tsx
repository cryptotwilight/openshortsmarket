import Link from 'next/link';

// ── Live deployed addresses (Somnia Testnet) ────────────────────────────────
const CONTRACTS = [
  { name: 'USDC',               addr: '0x930f7D7a0bbBAE86c7c259E73ba921D8E04d7e9b', note: 'Mock USDC (6 dec) — collateral & settlement' },
  { name: 'USDT',               addr: '0xb3d6fD5111011f23De89788df02761f142E7f261', note: 'Mock USDT (6 dec) — profit / debt settlement' },
  { name: 'SHIB',               addr: '0x7C6F6B5AA6e5e4b0EFb0814027fc7EAA4cff362d', note: 'Mock SHIB (6 dec) — shortable token' },
  { name: 'WETH',               addr: '0x4e60266bbBC15F62f9841b699c126e880C7d46cF', note: 'Mock WETH (6 dec) — shortable token' },
  { name: 'DIAOracleAdapter',   addr: '0x3CE8659Ba338F7e99a7C34688c13714136454518', note: 'Price oracle — wraps DIA V2 + CoinGecko fallback' },
  { name: 'DIA V2 (upstream)',  addr: '0x9206296Ea3aEE3E6bdC07F7AaeF14DfCf33d865D', note: 'Somnia-native DIA oracle (USDC/USD, USDT/USD feeds)' },
  { name: 'SwapRouter',         addr: '0x062f5F61D78f784E8dBcA5C5A27773432f9C8841', note: 'Mock AMM — token ↔ USDT at oracle price' },
  { name: 'PoolManager',        addr: '0xbeB8F29cc1232F2711419923814F2B093FcC3B2E', note: 'Liquidity pool for SHIB + WETH' },
  { name: 'ShortMarket',        addr: '0x36Bf8f682095f9Be22505e341F375eb47A8BDb50', note: 'Core: collateral, positions, settlement' },
  { name: 'AutomationVault',    addr: '0x34000eB71E01b89904Dc55D50896Cde46Dc3877a', note: 'TP/SL rule registry + Somnia Reactivity trigger' },
  { name: 'LiquidatorHandler',  addr: '0x31edf98d60faDc05f4B9457D2ed23F3F99e13d97', note: 'Reactivity subscriber — auto-liquidates on price events' },
];

const EXPLORER  = 'https://shannon-explorer.somnia.network/address';
const EXPLORER_TX = 'https://shannon-explorer.somnia.network/tx';

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="glass-card p-8 scroll-mt-24">
      <h2 className="text-2xl font-bold text-white mb-4">{title}</h2>
      {children}
    </section>
  );
}

function Code({ children }: { children: string }) {
  return (
    <pre className="bg-slate-900/80 border border-slate-700/50 rounded-lg p-4 text-sm text-slate-300 font-mono overflow-x-auto whitespace-pre-wrap leading-relaxed">
      {children}
    </pre>
  );
}

function Callout({ type, children }: { type: 'info' | 'warn' | 'tip'; children: React.ReactNode }) {
  const styles = {
    info: 'border-blue-500/30 bg-blue-500/5 text-blue-300',
    warn: 'border-yellow-500/30 bg-yellow-500/5 text-yellow-300',
    tip:  'border-emerald-500/30 bg-emerald-500/5 text-emerald-300',
  };
  const icons = { info: 'ℹ', warn: '⚠', tip: '✓' };
  return (
    <div className={`border rounded-lg p-4 text-sm ${styles[type]}`}>
      <span className="mr-2 font-bold">{icons[type]}</span>{children}
    </div>
  );
}

export default function Docs() {
  return (
    <div className="space-y-10 animate-in fade-in duration-500 max-w-4xl">

      {/* Header */}
      <div>
        <h1 className="text-4xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-violet-500 mb-3">
          Documentation
        </h1>
        <p className="text-slate-400 mb-1">
          OpenShorts Market (OSM) — decentralised short selling on Somnia testnet.
        </p>
        <p className="text-xs text-slate-500">
          Network: Somnia Testnet · Chain ID: 50312 (0xC488) · RPC: https://dream-rpc.somnia.network
        </p>
        <div className="flex flex-wrap gap-2 mt-4 text-xs">
          {[
            ['Overview',          '#overview'],
            ['Contracts',         '#contracts'],
            ['Collateral Model',  '#collateral'],
            ['Opening a Short',   '#open-short'],
            ['Take Profit / SL',  '#tp-sl'],
            ['Oracle',            '#oracle'],
            ['Reactivity',        '#reactivity'],
            ['Investor Guide',    '#investor-guide'],
            ['API Reference',     '#api-reference'],
          ].map(([label, href]) => (
            <a key={href} href={href}
              className="glass-card px-3 py-1.5 text-slate-300 hover:text-white transition rounded-lg">
              {label}
            </a>
          ))}
        </div>
      </div>

      {/* Overview */}
      <Section id="overview" title="Overview">
        <p className="text-slate-400 mb-4">
          OSM lets any user open a <strong className="text-white">short position</strong> against a token by
          borrowing it from a liquidity pool, immediately swapping it to USDT, and locking USDC as collateral.
          Profit is realised when the token price falls and the position closes — you buy back cheaper than you sold.
          Losses are deducted from the locked collateral.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm mb-4">
          {[
            ['Multi-Use Collateral',  'One $1000 USDC deposit backs multiple isolated positions simultaneously — 125% reserved per position, freed on close.'],
            ['Somnia Reactivity',     'LiquidatorHandler subscribes on-chain to PriceUpdated events. Liquidations fire in the same block as the price change — no keeper bots or cron jobs.'],
            ['Stable Settlement',     'All collateral, profit, and debt denominated in USDC / USDT. Traders never hold the volatile token — risk is purely on price direction.'],
          ].map(([t, b]) => (
            <div key={t as string} className="bg-slate-800/40 rounded-lg p-4">
              <p className="font-bold text-white mb-2">{t as string}</p>
              <p className="text-slate-400">{b as string}</p>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
          <div className="bg-slate-800/40 rounded-lg p-4">
            <p className="font-bold text-white mb-2">Two Roles</p>
            <ul className="text-slate-400 space-y-1 list-disc list-inside">
              <li><span className="text-violet-300">Liquidity Providers</span> — supply SHIB or WETH to the pool and earn borrow fees.</li>
              <li><span className="text-blue-300">Short Traders</span> — deposit USDC collateral, borrow tokens, profit from price drops.</li>
            </ul>
          </div>
          <div className="bg-slate-800/40 rounded-lg p-4">
            <p className="font-bold text-white mb-2">Supported Tokens</p>
            <ul className="text-slate-400 space-y-1 list-disc list-inside">
              <li><span className="text-white">SHIB</span> — price fed by CoinGecko via oracle-service (every 60 s)</li>
              <li><span className="text-white">WETH</span> — price fed by CoinGecko via oracle-service (every 60 s)</li>
              <li><span className="text-white">USDC / USDT</span> — price fed by DIA V2 native Somnia feed</li>
            </ul>
          </div>
        </div>
      </Section>

      {/* Contracts */}
      <Section id="contracts" title="Deployed Contracts">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-slate-400 uppercase bg-slate-800/50">
              <tr>
                <th className="px-4 py-3 rounded-tl-lg">Contract</th>
                <th className="px-4 py-3">Address</th>
                <th className="px-4 py-3 rounded-tr-lg">Role</th>
              </tr>
            </thead>
            <tbody>
              {CONTRACTS.map(c => (
                <tr key={c.addr} className="border-b border-slate-700/30 hover:bg-slate-800/20">
                  <td className="px-4 py-2 font-bold text-white whitespace-nowrap">{c.name}</td>
                  <td className="px-4 py-2">
                    <a href={`${EXPLORER}/${c.addr}`} target="_blank" rel="noreferrer"
                      className="text-blue-400 hover:text-blue-300 font-mono text-xs transition break-all">
                      {c.addr}
                    </a>
                  </td>
                  <td className="px-4 py-2 text-slate-400 text-xs">{c.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      {/* Collateral Model */}
      <Section id="collateral" title="Collateral Model">
        <div className="space-y-4 text-sm text-slate-400">
          <p>
            Before opening any short, a trader must <strong className="text-white">deposit USDC</strong> into
            ShortMarket. This deposit is the single collateral pool that backs all of the trader's positions.
          </p>

          <h3 className="text-white font-semibold">Key Terms</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {[
              ['Collateral',  'Total USDC deposited into ShortMarket — your entire backing pool.'],
              ['Reserved',    'USDC locked in active positions (125% of each position\'s entry value). Cannot be touched while the position is open.'],
              ['Available',   'Collateral − Reserved. This is what you can use to open new positions.'],
            ].map(([t, b]) => (
              <div key={t as string} className="bg-slate-800/40 rounded-lg p-3">
                <p className="text-white font-bold mb-1">{t as string}</p>
                <p className="text-xs">{b as string}</p>
              </div>
            ))}
          </div>

          <h3 className="text-white font-semibold mt-2">125% Collateral Ratio — Worked Example</h3>
          <Code>{`Scenario: Deposit $1,000 USDC. SHIB price = $0.000008.

Open Short — Borrow 1,000,000 SHIB:
  Position value  = 1,000,000 × $0.000008       = $8.00
  Required lock   = $8.00 × 1.25                = $10.00 USDC

After open:
  Collateral  = $1,000.00   (deposited, unchanged)
  Reserved    =    $10.00   (locked in position)
  Available   =   $990.00   (free for new positions)

Open a second short — Borrow 500,000 SHIB:
  Position value  = 500,000 × $0.000008          = $4.00
  Required lock   = $4.00 × 1.25                 = $5.00 USDC

After second open:
  Collateral  = $1,000.00
  Reserved    =    $15.00   ($10 + $5)
  Available   =   $985.00`}
          </Code>

          <h3 className="text-white font-semibold">Loss Deduction</h3>
          <p>
            When a position closes at a loss, the shortfall is deducted directly from your deposited collateral.
            On full liquidation, the entire <em>lockedUsdc</em> for that position is consumed.
          </p>
          <Code>{`Position: 1,000,000 SHIB at entry $0.000008
  heldUSDT        = $8.00   (received on open)
  lockedUSDC      = $10.00  (125% reserved)

Close — SHIB price rose to $0.000010 (loss scenario):
  Debt cost       = 1,000,000 × $0.000010       = $10.00 USDT
  Shortfall       = $10.00 - $8.00              =  $2.00 USDT
  Collateral hit  ≈ $2.00 USDC deducted from deposit

After close (loss):
  Collateral  = $998.00   ($1,000 - $2)
  Reserved    =   $0.00   (position closed)
  Available   = $998.00

Liquidation (full loss):
  Entire $10.00 lockedUSDC is consumed.
  Collateral  = $990.00   ($1,000 - $10)
  Available   = $990.00`}
          </Code>

          <h3 className="text-white font-semibold">Profit Return</h3>
          <Code>{`Close — SHIB price fell to $0.000006 (profit scenario):
  Debt cost       = 1,000,000 × $0.000006       = $6.00 USDT
  Profit          = $8.00 - $6.00               = $2.00 USDT  → sent to your wallet
  lockedUSDC      = $10.00 freed back to Available

After close (profit):
  Collateral  = $1,000.00  (unchanged — lock freed, no loss)
  Reserved    =    $0.00
  Available   = $1,000.00
  + $2.00 USDT sent to your wallet`}
          </Code>

          <Callout type="info">
            The <strong>Shortsboard</strong> header always shows live Collateral / Reserved / Available.
            Refresh the page after a close to see the updated balances.
          </Callout>
        </div>
      </Section>

      {/* Opening a Short */}
      <Section id="open-short" title="Opening a Short Position">
        <div className="space-y-4 text-sm text-slate-400">
          <ol className="list-decimal list-inside space-y-3">
            <li>
              <span className="text-slate-200 font-semibold">Connect wallet</span> — Somnia Testnet (chain 50312).
              Use the <em>Connect Wallet</em> button in the nav.
            </li>
            <li>
              <span className="text-slate-200 font-semibold">Deposit USDC collateral</span> — on the{' '}
              <Link href="/dashboard" className="text-blue-400 hover:text-blue-300">Shortsboard</Link>, enter an amount
              and click <strong className="text-white">Deposit</strong>. This is a one-time action that funds all future positions.
            </li>
            <li>
              <span className="text-slate-200 font-semibold">Choose a token and borrow amount</span> — select SHIB or WETH
              and enter how many tokens to borrow (e.g. 1,000,000 SHIB). The live oracle price is shown.
            </li>
            <li>
              <span className="text-slate-200 font-semibold">Collateral auto-calculated</span> — the required USDC
              (125% of position value at current price) is shown read-only. You cannot open if Available &lt; required.
            </li>
            <li>
              <span className="text-slate-200 font-semibold">Set Take Profit / Stop Loss</span> — auto-filled at ±20%
              of current price. Adjust freely within valid range (TP must be &lt; current, SL must be &gt; current for a short).
            </li>
            <li>
              <span className="text-slate-200 font-semibold">Click Execute Short Swap</span> — triggers two
              transactions: approve USDC → AutomationVault, then <code className="text-slate-300">openShortWithRules()</code>.
            </li>
          </ol>

          <h3 className="text-white font-semibold mt-2">What happens on-chain</h3>
          <Code>{`1. AutomationVault.openShortWithRules(SHIB, 1_000_000, 10_000_000, tpPrice, slPrice)
     ↳ Pulls 10 USDC from caller's wallet (lockedUsdc = $10)
     ↳ market.depositCollateral(10_000_000)   // vaults sub-deposit
     ↳ market.openShort(SHIB, 1_000_000, 10_000_000)
         ↳ poolManager.borrow(SHIB, 1_000_000)
         ↳ swapRouter.exactInputSingle(SHIB → USDT)  // heldUsdt = $8
         ↳ positions[N] = { user: vault, borrowAmount: 1M, lockedUsdc: 10, heldUsdt: 8 }
     ↳ rules[N] = { user: caller, tpPrice, slPrice }
2. Position N appears in "Your Active Open Shorts"`}
          </Code>

          <h3 className="text-white font-semibold mt-2">Lock Collateral vs No-Lock</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="bg-slate-800/40 rounded-lg p-3">
              <p className="text-white font-semibold mb-1">✓ Lock Collateral (default)</p>
              <ul className="space-y-1 text-xs text-slate-400 list-disc list-inside">
                <li>125% USDC reserved from your deposit</li>
                <li>TP/SL set — AutomationVault auto-closes at target</li>
                <li>Somnia Reactivity fires LiquidatorHandler if underwater</li>
                <li>No further action needed from you</li>
              </ul>
            </div>
            <div className="bg-slate-800/40 rounded-lg p-3 border border-yellow-500/20">
              <p className="text-yellow-300 font-semibold mb-1">⚠ No Collateral (advanced)</p>
              <ul className="space-y-1 text-xs text-slate-400 list-disc list-inside">
                <li>Borrowed tokens sent directly to your wallet</li>
                <li>You must manually swap and manage the hedge</li>
                <li>You must close before SL/TP — or your deposit is used</li>
                <li>No automatic closure — full responsibility on you</li>
              </ul>
            </div>
          </div>
        </div>
      </Section>

      {/* TP / SL */}
      <Section id="tp-sl" title="Take Profit & Stop Loss">
        <div className="space-y-4 text-sm text-slate-400">
          <p>
            For a <strong className="text-white">short position</strong>, you profit when price <em>falls</em>.
            Therefore:
          </p>
          <Code>{`Take Profit (TP)  — price you expect to fall to.
                    Must be BELOW current price.
                    e.g. current = $0.000010, TP = $0.000008  (−20%)

Stop Loss   (SL)  — price at which you cut losses if price rises.
                    Must be ABOVE current price.
                    e.g. current = $0.000010, SL = $0.000012  (+20%)

Trigger conditions (checked by AutomationVault):
  TP fires when:  oracle.getPrice(token) <= tpPrice
  SL fires when:  oracle.getPrice(token) >= slPrice`}
          </Code>

          <h3 className="text-white font-semibold">Trigger Flow</h3>
          <Code>{`Oracle emits PriceUpdated(token, newPrice)
  → Somnia Reactivity notifies LiquidatorHandler._onEvent()
      → LiquidatorHandler scans all positions for eligibility
          → calls automationVault.triggerAutomation(posId)
              → checkAutomation(posId) → true if TP or SL hit
              → market.closeShort(posId)  ← position closed
              → remaining collateral returned to user`}
          </Code>

          <Callout type="tip">
            You can also manually click <strong>Trigger TP/SL</strong> on any of your vault-managed positions
            at any time — the button calls <code>triggerAutomation(posId)</code> directly.
          </Callout>

          <h3 className="text-white font-semibold">Trading History</h3>
          <p>
            All closed positions appear in the <strong className="text-white">Trading History</strong> table below your active shorts.
            Each row shows: token, borrowed amount, held USDT at entry, locked USDC, profit or loss,
            outcome (Closed vs Liquidated), who closed it (Somnia Reactivity / TP-SL Auto / Manual),
            the block timestamp, and a link to the transaction on the explorer.
          </p>
        </div>
      </Section>

      {/* Oracle */}
      <Section id="oracle" title="Price Oracle — DIAOracleAdapter">
        <div className="space-y-4 text-sm text-slate-400">
          <p>
            The <strong className="text-white">DIAOracleAdapter</strong> (
            <a href={`${EXPLORER}/0x3CE8659Ba338F7e99a7C34688c13714136454518`}
              className="text-blue-400 hover:text-blue-300 font-mono text-xs transition" target="_blank" rel="noreferrer">
              0x3CE8659…
            </a>
            ) wraps the DIA V2 oracle deployed natively on Somnia and adds a CoinGecko fallback layer.
            All prices are stored and returned as 6-decimal integers ($1.00 = 1,000,000).
          </p>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead className="text-slate-400 uppercase bg-slate-800/50">
                <tr>
                  <th className="px-3 py-2">Token</th>
                  <th className="px-3 py-2">DIA Key</th>
                  <th className="px-3 py-2">Feed Source</th>
                  <th className="px-3 py-2">Update Frequency</th>
                </tr>
              </thead>
              <tbody className="text-slate-300">
                {[
                  ['USDC', 'USDC/USD', 'DIA V2 (native Somnia)', 'On-chain — MAIR 0.5% deviation'],
                  ['USDT', 'USDT/USD', 'DIA V2 (native Somnia)', 'On-chain — MAIR 0.5% deviation'],
                  ['SHIB', '—',        'CoinGecko → oracle-service.mjs', 'Every 60 s (must be running)'],
                  ['WETH', '—',        'CoinGecko → oracle-service.mjs', 'Every 60 s (must be running)'],
                ].map(([tok, key, src, freq]) => (
                  <tr key={tok} className="border-b border-slate-700/30 hover:bg-slate-800/20">
                    <td className="px-3 py-2 font-bold text-white">{tok}</td>
                    <td className="px-3 py-2 font-mono">{key}</td>
                    <td className="px-3 py-2">{src}</td>
                    <td className="px-3 py-2 text-slate-500">{freq}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <Callout type="warn">
            DIA V2 does not have ETH/USD or SHIB/USD feeds on Somnia testnet. SHIB and WETH prices are
            pushed by a background Node.js service (<code className="font-mono text-xs">contracts/scripts/oracle-service.mjs</code>).
            If that service is not running, SHIB and WETH prices will be stale. Run it with:
            <code className="block mt-2 text-xs font-mono text-yellow-200 bg-slate-900/60 p-2 rounded">node scripts/oracle-service.mjs</code>
          </Callout>

          <h3 className="text-white font-semibold">oracle-service.mjs — how it works</h3>
          <Code>{`Every 60 seconds:
  1. Fetch SHIB price from CoinGecko API  →  e.g. $0.00000618
  2. Fetch WETH price from CoinGecko API  →  e.g. $2,160.62
  3. Convert to 6-dec format:
       SHIB: 0.00000618 × 1e6 = 6        (stored as uint256: 6)
       WETH: 2160.62   × 1e6 = 2160620000
  4. Call DIAOracleAdapter.updatePrice(SHIB_ADDR, 6)
     Call DIAOracleAdapter.updatePrice(WETH_ADDR, 2160620000)
  5. Oracle emits FallbackPriceSet(token, price)
     → Somnia Reactivity picks up PriceUpdated and notifies subscribers`}
          </Code>
        </div>
      </Section>

      {/* Reactivity */}
      <Section id="reactivity" title="Somnia Reactivity Automation">
        <div className="space-y-4 text-sm text-slate-400">
          <p>
            Somnia&apos;s native reactivity engine lets smart contracts subscribe to on-chain events and execute
            logic in the <strong className="text-white">same block</strong> the event fires — no bots, no keepers,
            no missed liquidations.
          </p>

          <h3 className="text-white font-semibold">LiquidatorHandler</h3>
          <p>
            Deployed at{' '}
            <a href={`${EXPLORER}/0x31edf98d60faDc05f4B9457D2ed23F3F99e13d97`}
              className="text-blue-400 hover:text-blue-300 font-mono text-xs" target="_blank" rel="noreferrer">
              0x31edf98d60faDc05f4B9457D2ed23F3F99e13d97
            </a>.
            Extends <code className="text-slate-300">SomniaEventHandler</code> and is registered as a subscriber
            to <code className="text-slate-300">PriceUpdated</code> events from the DIAOracleAdapter.
          </p>

          <Code>{`Reactivity lifecycle:
  PriceUpdated(token, newPrice) emitted by DIAOracleAdapter
    → Reactivity engine calls LiquidatorHandler._onEvent(eventData)
        → For every active position:
            if currentDebt >= heldUsdt + lockedUsdc:
                → market.liquidatePosition(posId)   ← liquidation in same block
            elif automationVault.checkAutomation(posId):
                → automationVault.triggerAutomation(posId)  ← TP/SL close`}
          </Code>

          <h3 className="text-white font-semibold">Setup</h3>
          <p>
            Subscriptions are registered once via{' '}
            <code className="text-slate-300 text-xs">contracts/scripts/setupSubscriptions.mjs</code>.
            After any redeployment, run:
          </p>
          <Code>{`node scripts/setupSubscriptions.mjs`}</Code>

          <h3 className="text-white font-semibold">Live event feed</h3>
          <p>
            When you&apos;re connected, the <strong className="text-white">Live Events</strong> panel at the
            bottom of the Shortsboard shows the last 2.7 hrs of on-chain activity — ShortOpened, ShortClosed,
            Liquidated, PriceUpdated, FallbackPriceSet — each with a block explorer link.
          </p>

          <Callout type="info">
            Block explorer for Somnia Testnet:{' '}
            <a href="https://shannon-explorer.somnia.network" className="text-blue-400 underline text-xs"
              target="_blank" rel="noreferrer">
              https://shannon-explorer.somnia.network
            </a>
          </Callout>
        </div>
      </Section>

      {/* Investor Guide */}
      <Section id="investor-guide" title="Investor Guide">
        <div className="space-y-4 text-sm text-slate-400">
          <p>Earn yield by supplying SHIB or WETH to the liquidity pool. Traders borrow these tokens to short.</p>
          <ol className="list-decimal list-inside space-y-2">
            <li>Connect wallet → go to <Link href="/invest" className="text-blue-400 hover:text-blue-300">Invest</Link>.</li>
            <li>Choose SHIB or WETH, enter an amount, click <strong className="text-white">Supply</strong>. Two txs: approve then deposit.</li>
            <li>Your supplied balance and estimated APY appear under <em>Your Position</em>.</li>
            <li>Click <strong className="text-white">Withdraw</strong> to recover tokens at any time (subject to pool availability).</li>
          </ol>

          <h3 className="text-white font-semibold mt-2">APY Model</h3>
          <Code>{`estimatedAPY = utilisation × 25%

Example: Pool has 10,000,000 SHIB supplied, 7,000,000 borrowed.
  utilisation = 70%
  APY         = 70% × 25% = 17.5%`}
          </Code>
          <p>Fees accumulate in the pool contract and are proportionally distributed to all suppliers.</p>
        </div>
      </Section>

      {/* API Reference */}
      <Section id="api-reference" title="API Reference">
        <div className="space-y-6 text-sm">
          {[
            {
              contract: 'ShortMarket',
              addr: '0x36Bf8f682095f9Be22505e341F375eb47A8BDb50',
              fns: [
                ['depositCollateral(uint256 amount)',
                 'Deposit USDC into your collateral pool. Call once — backs all positions. Emits Deposited(user, amount).'],
                ['withdrawCollateral(uint256 amount)',
                 'Withdraw free USDC from your pool. Reverts if amount > getAvailableCapacity(). Emits Withdrawn(user, amount).'],
                ['openShort(address token, uint256 borrowAmount, uint256 lockUsdc)',
                 'Open a manual short. lockUsdc must be ≤ getAvailableCapacity(caller). Emits ShortOpened(user, posId, token, borrowAmount).'],
                ['closeShort(uint256 posId)',
                 'Close your own position. Profit in USDT returned to caller. Loss deducted from usdcDeposits[user]. Emits ShortClosed(user, posId, profit).'],
                ['liquidatePosition(uint256 posId)',
                 'Liquidate any position where currentDebt ≥ heldUsdt + lockedUsdc. Open to anyone; called by LiquidatorHandler automatically. Emits Liquidated(user, posId).'],
                ['getAvailableCapacity(address user) → uint256',
                 'Returns usdcDeposits[user] − sum(lockedUsdc of active positions owned by user). Used to gate openShort.'],
                ['usdcDeposits(address user) → uint256',
                 'Raw deposited collateral (before subtracting locked). Shown as "Collateral" on the Shortsboard.'],
                ['positions(uint256 posId) → Position',
                 'Returns: user, borrowToken, borrowAmount, lockedUsdc, heldUsdt, isActive.'],
              ],
            },
            {
              contract: 'AutomationVault',
              addr: '0x34000eB71E01b89904Dc55D50896Cde46Dc3877a',
              fns: [
                ['openShortWithRules(address token, uint256 borrowAmount, uint256 lockUsdc, uint256 tpPrice, uint256 slPrice)',
                 'Opens a short via the vault (vault owns position) and registers a TP/SL rule. Pulls lockUsdc USDC from msg.sender wallet. Use via Shortsboard "Open Short" with Lock Collateral checked.'],
                ['triggerAutomation(uint256 posId)',
                 'Close a vault-managed position if checkAutomation returns true. Called by Reactivity via LiquidatorHandler or manually by the trader.'],
                ['checkAutomation(uint256 posId) → bool',
                 'Returns true if oracle price has crossed TP or SL threshold for this position. Rule: price ≤ tpPrice OR price ≥ slPrice.'],
                ['rules(uint256 posId) → (address user, uint256 tpPrice, uint256 slPrice)',
                 'Read the TP/SL rule for a given position.'],
              ],
            },
            {
              contract: 'PoolManager',
              addr: '0xbeB8F29cc1232F2711419923814F2B093FcC3B2E',
              fns: [
                ['deposit(address token, uint256 amount)',
                 'Supply SHIB or WETH to the pool. Approve first. Emits Deposited(user, token, amount).'],
                ['withdraw(address token, uint256 amount)',
                 'Withdraw supplied tokens. Emits Withdrawn(user, token, amount).'],
                ['totalDeposits(address token) → uint256',
                 'Total tokens supplied to pool (in 6-dec units).'],
                ['totalBorrowed(address token) → uint256',
                 'Total tokens currently on loan to ShortMarket positions.'],
              ],
            },
            {
              contract: 'DIAOracleAdapter',
              addr: '0x3CE8659Ba338F7e99a7C34688c13714136454518',
              fns: [
                ['getPrice(address token) → uint256',
                 'Returns current price in 6-decimal USD ($1.00 = 1000000). Tries DIA V2 first, falls back to fallbackPrices[token].'],
                ['updatePrice(address token, uint256 price)',
                 'Owner-only. Set fallback price (used by oracle-service.mjs for SHIB and WETH). Emits FallbackPriceSet(token, price).'],
                ['getDIARaw(string key) → (uint128 price, uint128 timestamp)',
                 'Read raw DIA V2 price in 8-decimal format for a given key (e.g. "USDC/USD").'],
                ['setDiaKey(address token, string key)',
                 'Owner-only. Map a token address to its DIA key. Emits DiaKeySet(token, key).'],
              ],
            },
          ].map(({ contract, addr, fns }) => (
            <div key={contract}>
              <div className="flex items-center gap-3 mb-2">
                <h3 className="text-white font-bold">{contract}</h3>
                <a href={`${EXPLORER}/${addr}`} target="_blank" rel="noreferrer"
                  className="text-blue-400 hover:text-blue-300 font-mono text-xs transition">{addr}</a>
              </div>
              <div className="space-y-2">
                {fns.map(([sig, desc]) => (
                  <div key={sig as string} className="bg-slate-800/40 rounded p-3">
                    <code className="text-emerald-400 text-xs block mb-1 break-all">{sig as string}</code>
                    <p className="text-slate-400 text-xs">{desc as string}</p>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </Section>

      <p className="text-xs text-slate-600 text-center pb-4">
        Built on{' '}
        <a href="https://somnia.network" className="hover:text-slate-400 transition" target="_blank" rel="noreferrer">Somnia</a>
        {' · '}
        <a href="https://www.diadata.org/docs/guides/chain-specific-guide/somnia" className="hover:text-slate-400 transition" target="_blank" rel="noreferrer">DIA Somnia Docs</a>
        {' · '}
        <a href="https://github.com/cryptotwilight/openshortsmarket" className="hover:text-slate-400 transition" target="_blank" rel="noreferrer">GitHub</a>
      </p>
    </div>
  );
}
