'use client';

export default function Invest() {
  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-emerald-400 to-teal-400">
        Liquidity Pools
      </h1>
      <p className="text-slate-300">Provide assets to the OpenShorts market and earn yield from borrower fees and liquidations.</p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="glass-card p-8 border-t-4 border-t-emerald-500">
          <div className="flex justify-between items-start mb-6">
            <div>
              <h2 className="text-2xl font-bold text-white">SHIB Pool</h2>
              <p className="text-sm text-slate-400">Shiba Inu</p>
            </div>
            <div className="text-right">
              <div className="text-emerald-400 font-bold text-xl">12.5% APY</div>
              <p className="text-xs text-slate-400">Total Supplied: 45B SHIB</p>
            </div>
          </div>
          
          <div className="flex gap-4">
            <input type="number" placeholder="Amount" className="input-field" />
            <button className="btn-primary bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 shadow-emerald-500/30">
              Supply
            </button>
          </div>
        </div>

        <div className="glass-card p-8 border-t-4 border-t-blue-500">
          <div className="flex justify-between items-start mb-6">
            <div>
              <h2 className="text-2xl font-bold text-white">WETH Pool</h2>
              <p className="text-sm text-slate-400">Wrapped Ethereum</p>
            </div>
            <div className="text-right">
              <div className="text-blue-400 font-bold text-xl">8.2% APY</div>
              <p className="text-xs text-slate-400">Total Supplied: 150 WETH</p>
            </div>
          </div>
          
          <div className="flex gap-4">
            <input type="number" placeholder="Amount" className="input-field" />
            <button className="btn-primary">
              Supply
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
