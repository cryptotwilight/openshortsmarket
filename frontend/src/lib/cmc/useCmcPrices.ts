'use client';
import { useState, useEffect, useRef, useCallback } from 'react';

export interface CmcQuote {
  price:     number;
  change1h:  number;
  change24h: number;
  direction: 'up' | 'down' | 'flat'; // compared to previous poll
}

export type CmcPrices = Record<string, CmcQuote>;

const POLL_MS = 30_000;

export function useCmcPrices() {
  const [prices, setPrices]       = useState<CmcPrices>({});
  const [lastUpdated, setUpdated] = useState<Date | null>(null);
  const [error, setError]         = useState<string | null>(null);
  const prevRef = useRef<Record<string, number>>({});

  const fetchPrices = useCallback(async () => {
    try {
      const res = await fetch('/api/cmc-prices');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const raw: Record<string, { price: number; change1h: number; change24h: number }> = await res.json();

      const next: CmcPrices = {};
      for (const [sym, q] of Object.entries(raw)) {
        const prev = prevRef.current[sym];
        const direction: CmcQuote['direction'] =
          prev == null       ? 'flat' :
          q.price > prev     ? 'up'   :
          q.price < prev     ? 'down' : 'flat';
        next[sym] = { ...q, direction };
        prevRef.current[sym] = q.price;
      }

      setPrices(next);
      setUpdated(new Date());
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'fetch failed');
    }
  }, []);

  useEffect(() => {
    fetchPrices();
    const id = setInterval(fetchPrices, POLL_MS);
    return () => clearInterval(id);
  }, [fetchPrices]);

  return { prices, lastUpdated, error, refresh: fetchPrices };
}
