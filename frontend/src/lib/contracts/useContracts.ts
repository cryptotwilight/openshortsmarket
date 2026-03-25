'use client';
import { useMemo } from 'react';
import { ethers } from 'ethers';
import { useWallet } from '../wallet/WalletContext';
import { CONTRACTS, SOMNIA_CHAIN } from './addresses';
import { SHORT_MARKET_ABI, POOL_MANAGER_ABI, AUTOMATION_VAULT_ABI, ORACLE_ABI, ERC20_ABI } from './abis';

export function useContracts() {
  const { signer, provider } = useWallet();

  // Read-only provider fallback (no wallet needed for reads)
  const readProvider = useMemo(
    () => provider ?? new ethers.JsonRpcProvider(SOMNIA_CHAIN.rpcUrls[0]),
    [provider]
  );

  const signerOrProvider = signer ?? readProvider;

  return useMemo(() => ({
    shortMarket:     new ethers.Contract(CONTRACTS.SHORT_MARKET,     SHORT_MARKET_ABI,    signerOrProvider),
    poolManager:     new ethers.Contract(CONTRACTS.POOL_MANAGER,     POOL_MANAGER_ABI,    signerOrProvider),
    automationVault: new ethers.Contract(CONTRACTS.AUTOMATION_VAULT, AUTOMATION_VAULT_ABI, signerOrProvider),
    oracle:          new ethers.Contract(CONTRACTS.ORACLE,           ORACLE_ABI,          signerOrProvider),
    getERC20: (address: string) =>
      new ethers.Contract(address, ERC20_ABI, signerOrProvider),
    readProvider,
    hasSigner: !!signer,
  }), [signerOrProvider, readProvider, signer]);
}

// Helper: format 6-decimal bigint → display string
export const fmt6 = (v: bigint, dp = 4) =>
  (Number(v) / 1e6).toFixed(dp);

// Helper: parse user input string → 6-decimal bigint
export const parse6 = (s: string): bigint =>
  BigInt(Math.round(parseFloat(s || '0') * 1e6));
