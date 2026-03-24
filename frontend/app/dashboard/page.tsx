'use client';
import { useState } from 'react';

export default function Dashboard() {
  const [collateral, setCollateral] = useState("");
  const [borrowToken, setBorrowToken] = useState("SHIB");
  const [borrowAmount, setBorrowAmount] = useState("");
  const [lockedUsdc, setLockedUsdc] = useState("");
  const [tpPrice, setTpPrice] = useState("");
  const [slPrice, setSlPrice] = useState("");

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-indigo-400">
          User Dashboard
        </h1>
        <div className="flex gap-4">
          <div className="glass-card px-4 py-2 text-sm text-slate-300">
            Deposited USDC: <span className="text-white font-bold ml-2">$0.00</span>
          </div>
          <div className="glass-card px-4 py-2 text-sm text-slate-300">
            Available Capacity: <span className="text-emerald-400 font-bold ml-2">$0.00</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <section className="glass-card p-8">
          <h2 className="text-xl font-bold mb-4 text-slate-100">Deposit Collateral</h2>
          <div className="flex gap-4 mb-4">
            <input 
              type="number" 
              placeholder="Amount in USDC" 
              className="input-field" 
              value={collateral} 
              onChange={(e) => setCollateral(e.target.value)} 
            />
            <button className="btn-primary whitespace-nowrap">Deposit USDC</button>
          </div>
          <p className="text-xs text-slate-400">Multi-use collateral lets you isolate short positions while depositing once.</p>
        </section>

        <section className="glass-card p-8">
          <h2 className="text-xl font-bold mb-4 text-violet-400">Open Short Position</h2>
          
          <div className="space-y-4">
            <div className="flex gap-4">
              <select 
                className="input-field w-1/3"
                value={borrowToken}
                onChange={(e) => setBorrowToken(e.target.value)}
              >
                <option value="SHIB">SHIB</option>
                <option value="WETH">WETH</option>
              </select>
              <input 
                type="number" 
                placeholder="Borrow Amount" 
                className="input-field w-2/3" 
                value={borrowAmount} 
                onChange={(e) => setBorrowAmount(e.target.value)} 
              />
            </div>
            
            <input 
              type="number" 
              placeholder="Lock USDC Collateral (Capacity Loss)" 
              className="input-field" 
              value={lockedUsdc} 
              onChange={(e) => setLockedUsdc(e.target.value)} 
            />

            <div className="pt-4 border-t border-slate-700/50">
              <h3 className="text-sm font-semibold text-slate-300 mb-3">Reactivity Automation (Optional)</h3>
              <div className="flex gap-4">
                <input 
                  type="number" 
                  placeholder="Take Profit Price" 
                  className="input-field" 
                  value={tpPrice} 
                  onChange={(e) => setTpPrice(e.target.value)} 
                />
                <input 
                  type="number" 
                  placeholder="Stop Loss Price" 
                  className="input-field" 
                  value={slPrice} 
                  onChange={(e) => setSlPrice(e.target.value)} 
                />
              </div>
            </div>

            <button className="btn-primary w-full mt-2 py-3 rounded-xl font-bold bg-gradient-to-r from-violet-500 to-fuchsia-500 hover:from-violet-400 hover:to-fuchsia-400 shadow-lg shadow-violet-500/30">
              Execute Short Swap
            </button>
          </div>
        </section>
      </div>

      <section className="glass-card p-8">
        <h2 className="text-xl font-bold mb-6 text-slate-100">Your Active Open Shorts</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-300">
            <thead className="text-xs text-slate-400 uppercase bg-slate-800/50">
              <tr>
                <th className="px-6 py-3 rounded-tl-lg">Token</th>
                <th className="px-6 py-3">Borrowed</th>
                <th className="px-6 py-3">Held USDT</th>
                <th className="px-6 py-3">Locked USDC</th>
                <th className="px-6 py-3">TP / SL</th>
                <th className="px-6 py-3">Status</th>
                <th className="px-6 py-3 rounded-tr-lg text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {/* Empty state for preview */}
              <tr className="border-b border-slate-700/50 hover:bg-slate-800/20 transition-colors">
                <td className="px-6 py-4 font-bold text-white">SHIB</td>
                <td className="px-6 py-4">1,000,000</td>
                <td className="px-6 py-4 text-emerald-400">$20.00</td>
                <td className="px-6 py-4">$20.00</td>
                <td className="px-6 py-4 text-xs">
                  <span className="text-emerald-400">$0.00001</span> / <span className="text-red-400">$0.00003</span>
                </td>
                <td className="px-6 py-4"><span className="bg-emerald-500/20 text-emerald-400 px-2 py-1 rounded text-xs font-bold">Active</span></td>
                <td className="px-6 py-4 text-right">
                  <button className="text-red-400 hover:text-red-300 font-bold text-xs bg-red-500/10 px-3 py-1.5 rounded transition">Close</button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
