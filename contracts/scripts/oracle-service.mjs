/**
 * oracle-service.mjs — CoinGecko → DIAOracleAdapter fallback price keeper
 *
 * DIA Oracle V2 (Somnia testnet: 0x9206296Ea3aEE3E6bdC07F7AaeF14DfCf33d865D)
 * Live DIA feeds on testnet: USDC/USD · USDT/USD · BTC/USD · SOL/USD · ARB/USD · SOMI/USD
 *   → These are handled automatically on-chain; no push needed from this service.
 *
 * NOT on DIA testnet: ETH/USD (returns 0), SHIB (no feed)
 *   → This service pushes SHIB + WETH prices via CoinGecko every 60s.
 *
 * Usage:
 *   node scripts/oracle-service.mjs
 *
 * Env: SOMNIA_RPC_URL, PRIVATE_KEY (from .env)
 */
import 'dotenv/config';
import { ethers } from 'ethers';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __dir     = dirname(fileURLToPath(import.meta.url));
const addresses = JSON.parse(readFileSync(join(__dir, '../deployed-addresses.json'), 'utf8'));

const ADAPTER_ABI = [
  'function updatePrice(address token, uint256 price6dec) external',
  'function getPrice(address token) external view returns (uint256)',
  'function getDIARaw(string calldata key) external view returns (uint128 price, uint128 ts)',
  'event FallbackPriceSet(address indexed token, uint256 price)',
];

const provider = new ethers.JsonRpcProvider(process.env.SOMNIA_RPC_URL);
const signer   = new ethers.Wallet(process.env.PRIVATE_KEY.trim(), provider);
const adapter  = new ethers.Contract(addresses.ORACLE, ADAPTER_ABI, signer);
// Also update deploy script reference
const DIA_CHECKSUM = '0x9206296Ea3aEE3E6bdC07F7AaeF14DfCf33d865D';

// Tokens with no DIA feed on Somnia testnet → push via CoinGecko
const FALLBACK_TOKENS = [
  { id: 'shiba-inu',   address: addresses.SHIB, symbol: 'SHIB' },
  { id: 'weth',        address: addresses.WETH, symbol: 'WETH' },
];

async function fetchCoinGecko() {
  const ids  = FALLBACK_TOKENS.map(t => t.id).join(',');
  const url  = `https://api.coingecko.com/api/v3/simple/price?ids=${ids}&vs_currencies=usd`;
  const resp = await fetch(url);
  if (!resp.ok) throw new Error(`CoinGecko HTTP ${resp.status}`);
  return resp.json();
}

// $1.234567 → 1_234_567n  (6-decimal bigint)
const toPrice6 = (usd) => BigInt(Math.round(usd * 1_000_000));

async function logDIAFeeds() {
  // Log live DIA feeds (auto-updated on-chain — no push needed)
  for (const key of ['USDC/USD', 'USDT/USD']) {
    try {
      const [rawPrice, ts] = await adapter.getDIARaw(key);
      if (rawPrice > 0n) {
        const usd = Number(rawPrice) / 1e8;
        const age = Math.round(Date.now() / 1000 - Number(ts));
        console.log(`  [DIA live] ${key} = $${usd.toFixed(6)} (${age}s ago)`);
      } else {
        console.log(`  [DIA] ${key} = no data`);
      }
    } catch { /* ignore */ }
  }
  // ETH/USD intentionally returns 0 on Somnia testnet — WETH uses CoinGecko fallback
  console.log(`  [DIA] ETH/USD = not available on Somnia testnet → WETH uses CoinGecko`);
}

async function tick() {
  const now = new Date().toISOString();
  try {
    const data = await fetchCoinGecko();

    for (const token of FALLBACK_TOKENS) {
      const usd = data[token.id]?.usd;
      if (!usd) { console.warn(`[${now}] No CoinGecko price for ${token.symbol}`); continue; }
      const price = toPrice6(usd);
      try {
        const tx = await adapter.updatePrice(token.address, price);
        await tx.wait();
        console.log(`[${now}] ${token.symbol} = $${usd} → ${price} (tx ${tx.hash.slice(0,10)}…)`);
      } catch (e) {
        console.error(`[${now}] Failed to update ${token.symbol}: ${e.message}`);
      }
    }

    // Log DIA live feeds for info (auto-updated on-chain — no tx needed)
    await logDIAFeeds();

  } catch (e) {
    console.error(`[${now}] Fetch error: ${e.message}`);
  }
}

console.log('Oracle service starting…');
console.log(`  DIAOracleAdapter : ${addresses.ORACLE}`);
console.log(`  DIA Oracle V2    : ${addresses.DIA_ORACLE}`);
console.log(`  Signer           : ${await signer.getAddress()}`);
console.log(`  DIA live feeds   : USDC/USD · USDT/USD (auto-updated on-chain, no push needed)`);
console.log(`  CoinGecko push   : SHIB + WETH every 60s (ETH/USD not on Somnia testnet DIA)`);

await tick();
setInterval(tick, 60_000);
