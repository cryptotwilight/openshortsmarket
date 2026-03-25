'use client';
import { createContext, useContext, useState, useCallback, useEffect, ReactNode } from 'react';
import { ethers } from 'ethers';
import { SOMNIA_CHAIN } from '../contracts/addresses';

interface WalletState {
  address:     string | null;
  provider:    ethers.BrowserProvider | null;
  signer:      ethers.JsonRpcSigner   | null;
  chainId:     number | null;
  isConnected: boolean;
  isConnecting: boolean;
  error:       string | null;
  connect:     () => Promise<void>;
  disconnect:  () => void;
}

const WalletContext = createContext<WalletState>({
  address: null, provider: null, signer: null, chainId: null,
  isConnected: false, isConnecting: false, error: null,
  connect: async () => {}, disconnect: () => {},
});

export function WalletProvider({ children }: { children: ReactNode }) {
  const [address,      setAddress]      = useState<string | null>(null);
  const [provider,     setProvider]     = useState<ethers.BrowserProvider | null>(null);
  const [signer,       setSigner]       = useState<ethers.JsonRpcSigner | null>(null);
  const [chainId,      setChainId]      = useState<number | null>(null);
  const [isConnecting, setIsConnecting] = useState(false);
  const [error,        setError]        = useState<string | null>(null);

  const connect = useCallback(async () => {
    if (typeof window === 'undefined' || !window.ethereum) {
      setError('MetaMask not found. Please install it.');
      return;
    }
    setIsConnecting(true);
    setError(null);
    try {
      // Switch / add Somnia chain
      try {
        await window.ethereum.request({
          method: 'wallet_switchEthereumChain',
          params: [{ chainId: SOMNIA_CHAIN.chainId }],
        });
      } catch (switchErr: unknown) {
        if ((switchErr as { code: number }).code === 4902) {
          await window.ethereum.request({
            method: 'wallet_addEthereumChain',
            params: [SOMNIA_CHAIN],
          });
        } else {
          throw switchErr;
        }
      }
      const _provider = new ethers.BrowserProvider(window.ethereum);
      await _provider.send('eth_requestAccounts', []);
      const _signer  = await _provider.getSigner();
      const _address = await _signer.getAddress();
      const network  = await _provider.getNetwork();
      setProvider(_provider);
      setSigner(_signer);
      setAddress(_address);
      setChainId(Number(network.chainId));
    } catch (err: unknown) {
      setError((err as Error).message ?? 'Connection failed');
    } finally {
      setIsConnecting(false);
    }
  }, []);

  const disconnect = useCallback(() => {
    setAddress(null); setProvider(null); setSigner(null); setChainId(null);
  }, []);

  // Reconnect on reload if already authorised
  useEffect(() => {
    if (typeof window === 'undefined' || !window.ethereum) return;
    (window.ethereum as { request: (a: { method: string }) => Promise<string[]> })
      .request({ method: 'eth_accounts' })
      .then(async (accounts: string[]) => {
        if (accounts.length > 0) await connect();
      });
    const handleAccountsChanged = () => connect();
    const handleChainChanged    = () => connect();
    window.ethereum?.on('accountsChanged', handleAccountsChanged);
    window.ethereum?.on('chainChanged',    handleChainChanged);
    return () => {
      window.ethereum?.removeListener('accountsChanged', handleAccountsChanged);
      window.ethereum?.removeListener('chainChanged',    handleChainChanged);
    };
  }, [connect]);

  return (
    <WalletContext.Provider value={{
      address, provider, signer, chainId,
      isConnected: !!address, isConnecting, error,
      connect, disconnect,
    }}>
      {children}
    </WalletContext.Provider>
  );
}

export const useWallet = () => useContext(WalletContext);
