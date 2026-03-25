'use client';
import { useState, useEffect, useRef, useCallback } from 'react';
import { ethers } from 'ethers';
import { useContracts } from '../contracts/useContracts';

export interface ProtocolEvent {
  id:        string;   // txHash + logIndex
  type:      'ShortOpened' | 'ShortClosed' | 'Liquidated' | 'Deposited' | 'Withdrawn' | 'PriceUpdated' | 'FallbackPriceSet' | 'DiaKeySet';
  args:      Record<string, string>;
  txHash:    string;
  blockNum:  number;
  timestamp: Date;
}

export function useProtocolEvents() {
  const { shortMarket, oracle, readProvider } = useContracts();
  const [events, setEvents]  = useState<ProtocolEvent[]>([]);
  const lastBlockRef = useRef<number>(0);
  const seenRef      = useRef<Set<string>>(new Set());

  const parseLog = useCallback((log: ethers.Log, iface: ethers.Interface): ProtocolEvent | null => {
    try {
      const parsed = iface.parseLog({ topics: log.topics as string[], data: log.data });
      if (!parsed) return null;
      const id = `${log.transactionHash}-${log.index}`;
      if (seenRef.current.has(id)) return null;
      seenRef.current.add(id);

      const args: Record<string, string> = {};
      parsed.fragment.inputs.forEach((inp, i) => {
        const v = parsed.args[i];
        args[inp.name] = typeof v === 'bigint' ? v.toString() : String(v);
      });

      return {
        id, txHash: log.transactionHash, blockNum: log.blockNumber,
        timestamp: new Date(),
        type: parsed.name as ProtocolEvent['type'],
        args,
      };
    } catch { return null; }
  }, []);

  const poll = useCallback(async () => {
    try {
      const latest = await readProvider.getBlockNumber();
      // Somnia is ~5 blocks/second; look back 50000 blocks (~2.7 hrs) on first load
      const from   = lastBlockRef.current > 0 ? lastBlockRef.current + 1 : Math.max(0, latest - 50_000);
      if (from > latest) return;
      lastBlockRef.current = latest;

      const smIface = shortMarket.interface;
      const orIface = oracle.interface;

      const [smLogs, orLogs] = await Promise.all([
        readProvider.getLogs({ address: await shortMarket.getAddress(), fromBlock: from, toBlock: latest }),
        readProvider.getLogs({ address: await oracle.getAddress(),      fromBlock: from, toBlock: latest }),
      ]);

      const newEvents: ProtocolEvent[] = [];
      smLogs.forEach(l => { const e = parseLog(l, smIface); if (e) newEvents.push(e); });
      orLogs.forEach(l => { const e = parseLog(l, orIface); if (e) newEvents.push(e); });

      if (newEvents.length > 0)
        setEvents(prev => [...newEvents.reverse(), ...prev].slice(0, 100));
    } catch { /* ignore polling errors */ }
  }, [shortMarket, oracle, readProvider, parseLog]);

  useEffect(() => {
    poll();
    const id = setInterval(poll, 10_000); // poll every 10s
    return () => clearInterval(id);
  }, [poll]);

  const clearEvents = useCallback(() => setEvents([]), []);

  return { events, clearEvents };
}
