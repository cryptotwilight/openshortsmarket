import Link from 'next/link';

export default function Home() {
  return (
    <div className="flex-1 flex flex-col items-center justify-center text-center">

      <div className="flex flex-col items-center max-w-3xl glass-card p-12">
        <h1 className="text-5xl font-extrabold mb-6 tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-purple-500">
          Decentralized Shorts Market
        </h1>
        <p className="text-xl text-slate-300 mb-10 leading-relaxed">
          Put up multi-use stablecoin collateral to bet against the market. 
          Powered by Somnia Reactivity for ultra-fast on-chain liquidations.
        </p>

        <div className="flex flex-wrap gap-6 justify-center">
          <Link href="/dashboard" className="btn-primary text-lg px-8">
            Launch App
          </Link>
          <Link href="/invest" className="glass-card px-8 py-3 rounded-xl font-semibold hover:bg-slate-800 transition-colors border-slate-700">
            Provide Liquidity
          </Link>
          <Link href="/docs" className="glass-card px-8 py-3 rounded-xl font-semibold hover:bg-slate-800 transition-colors border-slate-700 text-slate-400">
            Docs
          </Link>
        </div>
        
        <div className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-8 text-left">
          <div>
            <h3 className="text-lg font-bold text-blue-400 mb-2">Multi-Use Collateral</h3>
            <p className="text-slate-400 text-sm">One USDC deposit backs multiple isolated short positions simultaneously.</p>
          </div>
          <div>
            <h3 className="text-lg font-bold text-violet-400 mb-2">Somnia Automation</h3>
            <p className="text-slate-400 text-sm">On-chain Take Profit and Stop Loss powered by Reactivity.</p>
          </div>
          <div>
            <h3 className="text-lg font-bold text-emerald-400 mb-2">Stable Settlements</h3>
            <p className="text-slate-400 text-sm">Collateral and profits are purely handled in USDC and USDT.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
