/**
 * setupSubscriptions.mjs — Register LiquidatorHandler with Somnia Reactivity
 *
 * This creates an on-chain subscription so that whenever any event fires on Somnia,
 * LiquidatorHandler._onEvent is called automatically to check and trigger TP/SL/liquidations.
 *
 * Usage: node scripts/setupSubscriptions.mjs
 */
import 'dotenv/config';
import { SDK } from '@somnia-chain/reactivity';
import { createWalletClient, createPublicClient, http, parseGwei, parseEther } from 'viem';
import { privateKeyToAccount } from 'viem/accounts';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __dir  = dirname(fileURLToPath(import.meta.url));
const addrs  = JSON.parse(readFileSync(join(__dir, '../deployed-addresses.json'), 'utf8'));

const SOMNIA_TESTNET = {
  id: 50312,
  name: 'Somnia Testnet',
  network: 'somnia-testnet',
  nativeCurrency: { decimals: 18, name: 'STT', symbol: 'STT' },
  rpcUrls: { default: { http: ['https://dream-rpc.somnia.network'] } },
};

const pk      = process.env.PRIVATE_KEY.trim().replace('0x', '');
const account = privateKeyToAccount(`0x${pk}`);

const publicClient = createPublicClient({ chain: SOMNIA_TESTNET, transport: http() });
const walletClient = createWalletClient({ account, chain: SOMNIA_TESTNET, transport: http() });

const sdk = new SDK({ public: publicClient, wallet: walletClient });

const handlerAddress = addrs.LIQUIDATOR_HANDLER;
console.log('Signer:           ', account.address);
console.log('LiquidatorHandler:', handlerAddress);

// Check signer SOMI balance
const balance = await publicClient.getBalance({ address: account.address });
console.log('Signer SOMI:      ', Number(balance) / 1e18, 'SOMI');

console.log('\nCreating Somnia Reactivity subscription...');

// Subscribe to oracle PriceUpdated/FallbackPriceSet events — fires every 60s when
// oracle-service.mjs pushes SHIB/WETH prices, triggering TP/SL/liquidation checks.
const result = await sdk.createSoliditySubscription({
  emitter:               addrs.ORACLE,           // watch oracle price events
  handlerContractAddress: handlerAddress,
  priorityFeePerGas:     parseGwei('2'),
  maxFeePerGas:          parseGwei('10'),
  gasLimit:              3_000_000n,
  isGuaranteed:          true,
  isCoalesced:           false,
});

if (result instanceof Error) {
  console.error('Failed:', result.message);
  process.exit(1);
}

console.log('\nSubscription created successfully!');
console.log(result);
