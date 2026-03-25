import Link from 'next/link';

const CONTRACTS = [
  { name: 'USDC (MockERC20)',   addr: '0xD3D7217045aDf0bF47A3e2C074E05c5F079E4F0e' },
  { name: 'USDT (MockERC20)',   addr: '0xd0C19F2CFeC6ad7daFd6DC59bA355f85c465D00E' },
  { name: 'SHIB (MockERC20)',   addr: '0xc312E018Ce44E92C6872f1EC09405f2890e66c8B' },
  { name: 'WETH (MockERC20)',   addr: '0x000E1720De97B76adC8BcfA9aC0b399AE99bad33' },
  { name: 'MockOracle',         addr: '0xE9Fffa888711F7A28e746443fC7784d3E7CA3569' },
  { name: 'MockSwapRouter',     addr: '0x3F69e349A799566D1b26035EF7A810D8db154A00' },
  { name: 'PoolManager',        addr: '0xcd389669Fc547c36172A56611b6692dA6f8e92fB' },
  { name: 'ShortMarket',        addr: '0x1C27C7ec3e946c1b50608995846e4ED2e72bDCda' },
  { name: 'AutomationVault',    addr: '0x305f0e03A81fcE7818c118142322bE6285ab5609' },
  { name: 'LiquidatorHandler',  addr: '0x48Beb45001e46dc21776Eb9c39DB54EB15Bcc5d9' },
];

const EXPLORER = 'https://shannon-explorer.somnia.network/address';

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
    <pre className="bg-slate-900/80 border border-slate-700/50 rounded-lg p-4 text-sm text-slate-300 font-mono overflow-x-auto whitespace-pre-wrap">
      {children}
    </pre>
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
        <p className="text-slate-400">
          OpenShorts Market (OSM) — decentralised short selling on Somnia testnet.
        </p>
        <div className="flex flex-wrap gap-3 mt-4 text-xs">
          {['Overview','Contracts','How It Works','Investor Guide','Trader Guide','Automation','API Reference'].map(s => (
            <a key={s} href={`#${s.toLowerCase().replace(/ /g,'-')}`}
              className="glass-card px-3 py-1.5 text-slate-300 hover:text-white transition rounded-lg">
              {s}
            </a>
          ))}
        </div>
      </div>

      {/* Overview */}
      <Section id="overview" title="Overview">
        <p className="text-slate-400 mb-4">
          OSM lets any user open a short position against a token by borrowing it from a liquidity pool,
          swapping it for USDT, and locking USDC collateral. Profits are realised when the token price
          drops and the position is closed. Losses are covered by the locked collateral.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
          {[
            ['Multi-Use Collateral', 'One USDC deposit backs multiple isolated positions simultaneously — no per-position lockup.'],
            ['Somnia Reactivity', 'LiquidatorHandler is a native on-chain subscriber. Liquidations fire in the same block as the price event — no keeper bots.'],
            ['Stable Settlement', 'All collateral and profits handled in USDC/USDT only. Traders never hold the volatile asset.'],
          ].map(([title, body]) => (
            <div key={title as string} className="bg-slate-800/40 rounded-lg p-4">
              <p className="font-bold text-white mb-2">{title}</p>
              <p className="text-slate-400">{body}</p>
            </div>
          ))}
        </div>
      </Section>

      {/* Contracts */}
      <Section id="contracts" title="Deployed Contracts">
        <p className="text-slate-400 mb-4 text-sm">
          Network: <span className="text-white font-mono">Somnia Testnet</span> · Chain ID: <span className="text-white font-mono">50312 (0xC488)</span> · RPC: <span className="text-white font-mono">https://dream-rpc.somnia.network</span>
        </p>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-slate-400 uppercase bg-slate-800/50">
              <tr>
                <th className="px-4 py-3 rounded-tl-lg">Contract</th>
                <th className="px-4 py-3 rounded-tr-lg">Address</th>
              </tr>
            </thead>
            <tbody>
              {CONTRACTS.map(c => (
                <tr key={c.addr} className="border-b border-slate-700/30 hover:bg-slate-800/20">
                  <td className="px-4 py-3 font-bold text-white">{c.name}</td>
                  <td className="px-4 py-3">
                    <a href={`${EXPLORER}/${c.addr}`} target="_blank" rel="noreferrer"
                      className="text-blue-400 hover:text-blue-300 font-mono text-xs transition">
                      {c.addr}
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      {/* How It Works */}
      <Section id="how-it-works" title="How It Works">
        <div className="space-y-4 text-slate-400 text-sm">
          <p>The protocol has two roles — <span className="text-white">Liquidity Providers</span> and <span className="text-white">Short Traders</span>.</p>
          <ol className="list-decimal list-inside space-y-3">
            <li><span className="text-slate-200">Investors deposit SHIB or WETH</span> into the PoolManager. These tokens are the assets that traders will borrow.</li>
            <li><span className="text-slate-200">Traders deposit USDC</span> as multi-use collateral into ShortMarket.</li>
            <li><span className="text-slate-200">Traders open a short</span> by specifying a token to borrow, a borrow amount, and a USDC collateral amount to lock. The market borrows from the pool, swaps to USDT via MockSwapRouter, and records the position.</li>
            <li><span className="text-slate-200">To close</span>, the protocol buys back the borrowed tokens using held USDT, repays the pool, and credits profit (or debits loss) to the trader's collateral balance.</li>
            <li><span className="text-slate-200">Liquidation</span> is triggered when a position's debt exceeds its held USDT plus locked collateral. Anyone can call <code className="text-slate-300">liquidatePosition()</code>, or the LiquidatorHandler fires automatically via Somnia Reactivity.</li>
          </ol>
        </div>
      </Section>

      {/* Investor Guide */}
      <Section id="investor-guide" title="Investor Guide">
        <div className="space-y-4 text-sm text-slate-400">
          <p>Earn yield on idle SHIB and WETH by providing liquidity to the protocol.</p>
          <h3 className="text-white font-semibold">Steps</h3>
          <ol className="list-decimal list-inside space-y-2">
            <li>Connect your Somnia testnet wallet via the nav bar.</li>
            <li>Go to <Link href="/invest" className="text-blue-400 hover:text-blue-300">Invest</Link>.</li>
            <li>Enter an amount of SHIB or WETH and click <strong className="text-white">Supply</strong>. You will be prompted to approve the token then deposit.</li>
            <li>Your position shows under <em>Your Position</em> in each pool card.</li>
            <li>Click <strong className="text-white">Withdraw</strong> to recover your tokens (subject to available pool liquidity).</li>
          </ol>
          <h3 className="text-white font-semibold mt-4">APY Model</h3>
          <p>APY is estimated as <code className="text-slate-300">utilisation × 25%</code>. At 100% utilisation the pool earns 25% APY from borrower fees.</p>
        </div>
      </Section>

      {/* Trader Guide */}
      <Section id="trader-guide" title="Trader Guide">
        <div className="space-y-4 text-sm text-slate-400">
          <p>Open a short position in three steps.</p>
          <ol className="list-decimal list-inside space-y-2">
            <li>Connect wallet and go to <Link href="/dashboard" className="text-blue-400 hover:text-blue-300">Dashboard</Link>.</li>
            <li><strong className="text-white">Deposit USDC collateral</strong> — this is multi-use, so one deposit backs multiple positions.</li>
            <li><strong className="text-white">Open Short</strong> — select the token, set borrow amount and locked USDC. Optionally set Take Profit and Stop Loss prices to route through AutomationVault.</li>
          </ol>
          <h3 className="text-white font-semibold mt-4">PnL Calculation</h3>
          <Code>{`Profit = heldUSDT - (borrowAmount × currentPrice)
Loss   = lockedUSDC is reduced when price rises above entry`}</Code>
          <p>A <span className="text-red-400">[HIGH RISK]</span> badge appears when unrealised loss exceeds 80% of locked collateral.</p>
        </div>
      </Section>

      {/* Automation */}
      <Section id="automation" title="Somnia Reactivity Automation">
        <div className="space-y-4 text-sm text-slate-400">
          <p>
            When you set a <span className="text-emerald-400">Take Profit</span> or <span className="text-red-400">Stop Loss</span> price, the position is opened via <strong className="text-white">AutomationVault</strong>.
            The vault registers the rule on-chain. When the oracle price crosses the threshold, <code className="text-slate-300">triggerAutomation(posId)</code> can be called by anyone — or fires automatically via the Somnia Reactivity subscription.
          </p>
          <h3 className="text-white font-semibold">Trigger conditions</h3>
          <Code>{`Take Profit: currentPrice <= tpPrice  (price dropped to your target)
Stop Loss:  currentPrice >= slPrice  (price rose above your limit)`}</Code>
          <h3 className="text-white font-semibold mt-4">LiquidatorHandler</h3>
          <p>
            Deployed at <span className="text-white font-mono text-xs">0x48Beb45001e46dc21776Eb9c39DB54EB15Bcc5d9</span>.
            Registered with the Somnia reactivity engine via <code className="text-slate-300">setupSubscriptions.ts</code>.
            Fires on every <code className="text-slate-300">PriceUpdated</code> event and calls <code className="text-slate-300">triggerAutomation</code> for any eligible position.
          </p>
        </div>
      </Section>

      {/* API Reference */}
      <Section id="api-reference" title="API Reference">
        <div className="space-y-6 text-sm">
          {[
            {
              contract: 'ShortMarket',
              addr: '0x1C27C7ec…2bDCda',
              fns: [
                ['depositCollateral(uint256 amount)', 'Deposit USDC as multi-use collateral.'],
                ['withdrawCollateral(uint256 amount)', 'Withdraw free USDC collateral.'],
                ['openShort(address token, uint256 borrowAmount, uint256 lockUsdc)', 'Open a manual short position.'],
                ['closeShort(uint256 posId)', 'Manually close your position and receive profit/loss.'],
                ['liquidatePosition(uint256 posId)', 'Liquidate an underwater position (open to anyone).'],
                ['getAvailableCapacity(address user) → uint256', 'Returns free USDC not locked in open positions.'],
              ],
            },
            {
              contract: 'PoolManager',
              addr: '0xcd389669…8e92fB',
              fns: [
                ['deposit(address token, uint256 amount)', 'Supply SHIB or WETH to earn yield.'],
                ['withdraw(address token, uint256 amount)', 'Withdraw your supplied tokens.'],
                ['totalDeposits(address token) → uint256', 'Total tokens supplied to the pool.'],
                ['totalBorrowed(address token) → uint256', 'Total tokens currently lent to ShortMarket.'],
              ],
            },
            {
              contract: 'AutomationVault',
              addr: '0x305f0e03…ab5609',
              fns: [
                ['openShortWithRules(address token, uint256 borrowAmount, uint256 lockUsdc, uint256 tpPrice, uint256 slPrice)', 'Open a short with on-chain TP/SL rules.'],
                ['triggerAutomation(uint256 posId)', 'Close a vault-managed position if TP or SL is met.'],
                ['checkAutomation(uint256 posId) → bool', 'Returns true if the position is eligible for automation.'],
              ],
            },
          ].map(({ contract, addr, fns }) => (
            <div key={contract}>
              <h3 className="text-white font-bold mb-1">{contract} <span className="text-xs text-slate-500 font-mono font-normal">{addr}</span></h3>
              <div className="space-y-1">
                {fns.map(([sig, desc]) => (
                  <div key={sig as string} className="bg-slate-800/40 rounded p-3">
                    <code className="text-emerald-400 text-xs block mb-1">{sig}</code>
                    <p className="text-slate-400 text-xs">{desc}</p>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </Section>

      <p className="text-xs text-slate-600 text-center pb-4">
        Built on <a href="https://somnia.network" className="hover:text-slate-400 transition" target="_blank" rel="noreferrer">Somnia</a> ·{' '}
        <a href="https://github.com/cryptotwilight/openshortsmarket" className="hover:text-slate-400 transition" target="_blank" rel="noreferrer">GitHub</a>
      </p>
    </div>
  );
}
