import { SDK } from '@somnia-chain/reactivity';
import { createWalletClient, createPublicClient, http, parseGwei } from 'viem';
import { privateKeyToAccount } from 'viem/accounts';
import * as dotenv from 'dotenv';
dotenv.config();

const SOMNIA_TESTNET = {
  id: 50312,
  name: 'Somnia Testnet',
  network: 'somnia-testnet',
  nativeCurrency: { decimals: 18, name: 'SOMI', symbol: 'SOMI' },
  rpcUrls: { default: { http: ['https://dream-rpc.somnia.network'] } },
};

async function main() {
  const privateKey = process.env.PRIVATE_KEY;
  if (!privateKey) throw new Error("Missing PRIVATE_KEY in .env");

  // account needs a 0x prefix for viem
  const account = privateKeyToAccount(`0x${privateKey.replace('0x', '')}` as `0x${string}`);

  const publicClient = createPublicClient({
    chain: SOMNIA_TESTNET,
    transport: http()
  });

  const walletClient = createWalletClient({
    account,
    chain: SOMNIA_TESTNET,
    transport: http()
  });

  const sdk = new SDK({
    public: publicClient,
    wallet: walletClient,
  });

  const handlerAddress = process.env.LIQUIDATOR_HANDLER_ADDRESS;
  if (!handlerAddress) throw new Error("Missing LIQUIDATOR_HANDLER_ADDRESS in .env");

  console.log("Creating Somnia Reactivity Subscription for LiquidatorHandler at:", handlerAddress);

  // We do not need to supply SOMI as the user wallet already holds the min balance
  const subscription = await sdk.createSoliditySubscription({
    handlerContractAddress: handlerAddress,
    priorityFeePerGas: parseGwei('2'),
    maxFeePerGas: parseGwei('10'),
    gasLimit: 3000000n, // High gas limit for iteration logic
    isGuaranteed: true,
    isCoalesced: false,
  });

  console.log("Subscription created successfully:", subscription);
}

main().catch(console.error);
