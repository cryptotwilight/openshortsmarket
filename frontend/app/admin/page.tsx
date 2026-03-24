'use client';

export default function Admin() {
  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-orange-400 to-red-400">
        Admin Console
      </h1>
      <p className="text-slate-300">Monitor protocol health, approve new token pools for shorting, and check Somnia Reactivity status.</p>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <section className="glass-card p-8">
          <h2 className="text-xl font-bold mb-4 text-white">Approve New Asset Pool</h2>
          <div className="flex gap-4 mb-4">
            <input type="text" placeholder="Token Contract Address" className="input-field" />
            <button className="btn-primary bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-400 hover:to-red-400 shadow-orange-500/30 whitespace-nowrap">
              Approve Pool
            </button>
          </div>
          <p className="text-xs text-slate-400">Only tokens with reliable Somnia oracle feeds should be approved.</p>
        </section>

        <section className="glass-card p-8 border border-red-500/30 bg-red-500/5">
          <h2 className="text-xl font-bold mb-4 text-red-400">System Monitoring</h2>
          <div className="space-y-4">
            <div className="flex justify-between items-center border-b border-slate-700/50 pb-2">
              <span className="text-slate-300">Somnia Oracle Status</span>
              <span className="text-emerald-400 font-bold flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                Active and Syncing
              </span>
            </div>
            <div className="flex justify-between items-center border-b border-slate-700/50 pb-2">
              <span className="text-slate-300">Reactivity Subscriptions</span>
              <span className="text-emerald-400 font-bold">Configured (min 32 SOMI valid)</span>
            </div>
            <div className="flex justify-between items-center pb-2">
              <span className="text-slate-300">Global Bad Debt</span>
              <span className="text-white font-bold">$0.00 USDC</span>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
