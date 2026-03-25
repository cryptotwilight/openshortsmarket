// Populated by contracts/scripts/deploy.ts → deployed-addresses.json
// Update these after each deployment

import deployedRaw from "../../../deployed-addresses.json";

const deployed = deployedRaw as Record<string, string | number>;

export const CONTRACTS = {
  USDC:               deployed.USDC              as string,
  USDT:               deployed.USDT              as string,
  SHIB:               deployed.SHIB              as string,
  WETH:               deployed.WETH              as string,
  ORACLE:             deployed.ORACLE            as string,
  SWAP_ROUTER:        deployed.SWAP_ROUTER       as string,
  POOL_MANAGER:       deployed.POOL_MANAGER      as string,
  SHORT_MARKET:       deployed.SHORT_MARKET      as string,
  AUTOMATION_VAULT:   deployed.AUTOMATION_VAULT  as string,
  LIQUIDATOR_HANDLER: deployed.LIQUIDATOR_HANDLER as string,
};

export const SUPPORTED_TOKENS = [
  { symbol: "SHIB", address: CONTRACTS.SHIB, name: "Shiba Inu",     decimals: 6 },
  { symbol: "WETH", address: CONTRACTS.WETH, name: "Wrapped Ether", decimals: 6 },
] as const;

export const SOMNIA_CHAIN = {
  chainId:         "0xC488",  // 50312 hex
  chainName:       "Somnia Testnet",
  nativeCurrency:  { name: "SOMI", symbol: "STT", decimals: 18 },
  rpcUrls:         ["https://dream-rpc.somnia.network"],
  blockExplorerUrls: ["https://shannon-explorer.somnia.network"],
} as const;

export const SOMNIA_EXPLORER = 'https://shannon-explorer.somnia.network';
export const explorerTx   = (hash: string) => `${SOMNIA_EXPLORER}/tx/${hash}`;
export const explorerAddr = (addr: string) => `${SOMNIA_EXPLORER}/address/${addr}`;
