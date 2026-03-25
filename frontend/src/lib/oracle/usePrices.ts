'use client';
import { useState, useEffect, useCallback } from 'react';
import { useContracts } from '../contracts/useContracts';
import { CONTRACTS } from '../contracts/addresses';

export interface TokenPrices {
  USDC: number; USDT: number; SHIB: number; WETH: number;
  lastUpdated: Date | null;
}

const COINGECKO_URL =
  'https://api.coingecko.com/api/v3/simple/price?ids=shiba-inu,ethereum,usd-coin,tether&vs_currencies=usd';

export function usePrices() {
  const { oracle } = useContracts();
  const [prices, setPrices]   = useState<TokenPrices>({ USDC: 1, USDT: 1, SHIB: 0, WETH: 0, lastUpdated: null });
  const [loading, setLoading] = useState(true);

  const fetchOnChainPrices = useCallback(async () => {
    try {
      const [usdc, usdt, shib, weth] = await Promise.all([
        oracle.getPrice(CONTRACTS.USDC),
        oracle.getPrice(CONTRACTS.USDT),
        oracle.getPrice(CONTRACTS.SHIB),
        oracle.getPrice(CONTRACTS.WETH),
      ]);
      setPrices({
        USDC: Number(usdc) / 1e6,
        USDT: Number(usdt) / 1e6,
        SHIB: Number(shib) / 1e6,
        WETH: Number(weth) / 1e6,
        lastUpdated: new Date(),
      });
    } catch {
      // Fallback to CoinGecko if on-chain read fails
      try {
        const res  = await fetch(COINGECKO_URL);
        const data = await res.json();
        setPrices({
          USDC: data['usd-coin']?.usd ?? 1,
          USDT: data['tether']?.usd   ?? 1,
          SHIB: data['shiba-inu']?.usd ?? 0,
          WETH: data['ethereum']?.usd  ?? 0,
          lastUpdated: new Date(),
        });
      } catch { /* ignore */ }
    } finally {
      setLoading(false);
    }
  }, [oracle]);

  useEffect(() => {
    fetchOnChainPrices();
    const id = setInterval(fetchOnChainPrices, 30_000);
    return () => clearInterval(id);
  }, [fetchOnChainPrices]);

  return { prices, loading, refresh: fetchOnChainPrices };
}
