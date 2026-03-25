'use client';
import { useState, useEffect, useCallback } from 'react';
import { useContracts } from '../contracts/useContracts';
import { CONTRACTS, SUPPORTED_TOKENS } from '../contracts/addresses';

export interface TradeRecord {
  posId:        number;
  symbol:       string;
  borrowAmount: bigint;
  entryUsdt:    bigint;   // heldUsdt when position was opened
  lockedUsdc:   bigint;
  profitUsdt:   bigint;   // USDT Transfer from ShortMarket in close tx (0 = loss)
  outcome:      'closed' | 'liquidated';
  closedBy:     'reactivity' | 'tp-sl' | 'manual';
  txHash:       string;
  blockNum:     number;
  timestamp:    Date;
}

export function useTradingHistory() {
  const { shortMarket, readProvider } = useContracts();
  const [history, setHistory] = useState<TradeRecord[]>([]);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const latest = await readProvider.getBlockNumber();
      const from   = Math.max(0, latest - 500_000); // ~27 hrs at 5 blocks/sec

      const smAddr = await shortMarket.getAddress();

      const [closedLogs, liquidatedLogs] = await Promise.all([
        readProvider.getLogs({
          address: smAddr,
          topics: [shortMarket.interface.getEvent('ShortClosed')!.topicHash],
          fromBlock: from, toBlock: latest,
        }),
        readProvider.getLogs({
          address: smAddr,
          topics: [shortMarket.interface.getEvent('Liquidated')!.topicHash],
          fromBlock: from, toBlock: latest,
        }),
      ]);

      // Combine and sort descending by block
      const allLogs = [
        ...closedLogs.map(l => ({ ...l, outcome: 'closed' as const })),
        ...liquidatedLogs.map(l => ({ ...l, outcome: 'liquidated' as const })),
      ].sort((a, b) => b.blockNumber - a.blockNumber).slice(0, 30);

      const records: TradeRecord[] = [];

      for (const log of allLogs) {
        try {
          const parsed = shortMarket.interface.parseLog({ topics: log.topics as string[], data: log.data });
          if (!parsed) continue;
          const posId = Number(parsed.args.posId ?? parsed.args[1]);

          // Read position data (still stored after close)
          const pos = await shortMarket.positions(posId);
          const sym = SUPPORTED_TOKENS.find(t => t.address.toLowerCase() === pos.borrowToken.toLowerCase())?.symbol ?? 'UNKNOWN';

          // Fetch tx to determine who closed
          const tx = await readProvider.getTransaction(log.transactionHash);
          let closedBy: TradeRecord['closedBy'] = 'manual';
          if (tx?.to) {
            const to = tx.to.toLowerCase();
            if (to === CONTRACTS.LIQUIDATOR_HANDLER.toLowerCase()) closedBy = 'reactivity';
            else if (to === CONTRACTS.AUTOMATION_VAULT.toLowerCase())  closedBy = 'tp-sl';
          }

          // Look for USDT profit Transfer from ShortMarket in receipt
          let profitUsdt = 0n;
          try {
            const receipt = await readProvider.getTransactionReceipt(log.transactionHash);
            if (receipt) {
              const TRANSFER_TOPIC = '0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef';
              const smPadded = smAddr.toLowerCase().replace('0x', '').padStart(64, '0');
              for (const l of receipt.logs) {
                if (
                  l.address.toLowerCase() === CONTRACTS.USDT.toLowerCase() &&
                  l.topics[0] === TRANSFER_TOPIC &&
                  l.topics[1]?.toLowerCase().endsWith(smPadded.slice(-40))
                ) {
                  profitUsdt = BigInt(l.data);
                  break;
                }
              }
            }
          } catch { /* ignore profit lookup failure */ }

          // Get actual block timestamp
          let timestamp = new Date();
          try {
            const block = await readProvider.getBlock(log.blockNumber);
            if (block) timestamp = new Date(Number(block.timestamp) * 1000);
          } catch { /* fallback to now */ }

          records.push({
            posId, symbol: sym,
            borrowAmount: pos.borrowAmount,
            entryUsdt: pos.heldUsdt,
            lockedUsdc: pos.lockedUsdc,
            profitUsdt,
            outcome: log.outcome,
            closedBy,
            txHash: log.transactionHash,
            blockNum: log.blockNumber,
            timestamp,
          });
        } catch { /* skip this record */ }
      }

      setHistory(records);
    } catch { /* ignore */ } finally { setLoading(false); }
  }, [shortMarket, readProvider]);

  useEffect(() => {
    load();
    const id = setInterval(load, 30_000);
    return () => clearInterval(id);
  }, [load]);

  return { history, loading, refresh: load };
}
