# Open Shorts Market (OSM)

> Decentralised short selling, built on [Somnia](https://somnia.network).

OSM is an on-chain short sellers market that lets users open leveraged short positions against popular crypto tokens. Positions are collateralised in USDC, backed by on-chain liquidity pools, and settled automatically using Somnia's reactivity engine — no keeper bots, no off-chain watchers.

---

## How It Works

```
Liquidity Provider                OSM Pool                Short Trader
      │                               │                         │
      │──── deposit(token) ──────────►│                         │
      │                               │◄── openShort(token) ────│
      │                               │     (requires liquidity) │
      │                               │                         │
      │              ┌────────────────┘                         │
      │              │  Somnia Reactivity Engine                 │
      │              │  (watches oracle price feeds)             │
      │              └────────────────┐                         │
      │                               │                         │
      │          Price drops          │         Price rises      │
      │          ───────────          │         ────────────     │
      │          Trader profits       │         Instant liquidation
      │          LP earns fee         │         LP capital protected
```

**Collateral splitting** — unlike other protocols, traders can divide a single USDC deposit across multiple markets and positions simultaneously, maximising capital efficiency.

**On-chain everything** — every position, liquidation, fee distribution, and collateral movement is recorded on Somnia. Fully auditable, no black boxes.

---

## Architecture

### Smart Contracts (`/contracts`)

| Contract | Description |
|---|---|
| `ShortMarket.sol` | Core trading contract. Handles collateral deposits/withdrawals, opening and closing short positions, and manual liquidations. |
| `PoolManager.sol` | Manages liquidity pools. LPs deposit tokens; the pool lends them to `ShortMarket` to back short positions. Tracks borrows and repayments per token. |
| `AutomationVault.sol` | Wraps `ShortMarket` with rule-based automation. Users set a take-profit and stop-loss price at open time; the vault closes the position automatically when either threshold is hit. |
| `LiquidatorHandler.sol` | The Somnia reactivity subscriber. Registered on-chain with the Somnia reactivity engine — fires `triggerAutomation()` atomically the moment a price condition is met. |
| `MockOracle.sol` | Test oracle that provides token price feeds (replace with a live oracle in production). |
| `MockSwapRouter.sol` | Test swap router for converting borrowed tokens to USDT on position open/close (replace with a live DEX router in production). |
| `MockERC20.sol` | Mintable ERC-20 used for USDC and USDT in the test environment. |

### Frontend (`/frontend`)

Next.js (App Router) + TypeScript frontend. Connects to the Somnia testnet and surfaces the full OSM workflow — add liquidity, open/close shorts, split collateral, and view positions.

---

## Somnia Reactivity

OSM uses the [`@somnia-chain/reactivity`](https://www.npmjs.com/package/@somnia-chain/reactivity) SDK to register `LiquidatorHandler` as a guaranteed on-chain subscriber.

When a price crosses a stop-loss or take-profit threshold, the Somnia network fires the subscription **in the same block** — no off-chain bot required, no congestion delay, no missed liquidations.

Subscription parameters (configured in `setupSubscriptions.ts`):

| Parameter | Value |
|---|---|
| Priority fee | 2 gwei |
| Max fee | 10 gwei |
| Gas limit | 3,000,000 |
| Guaranteed execution | ✓ |
| Coalescing | ✗ |

---

## Getting Started

### Prerequisites

- Node.js ≥ 18
- A Somnia testnet wallet with test STT for gas
- `PRIVATE_KEY` in your environment

### 1. Clone the repo

```bash
git clone https://github.com/cryptotwilight/openshortsmarket.git
cd openshortsmarket
```

### 2. Deploy contracts

```bash
cd contracts
npm install
cp .env.example .env          # add your PRIVATE_KEY
npx hardhat run scripts/deploy.ts --network somnia
```

The script deploys all eight contracts in order, links them, and mints test USDC/USDT to a designated wallet. Note the `LiquidatorHandler` address from the output.

### 3. Register the Somnia reactivity subscription

```bash
LIQUIDATOR_HANDLER_ADDRESS=<address from step 2> \
npx hardhat run scripts/setupSubscriptions.ts --network somnia
```

This registers `LiquidatorHandler` with the Somnia reactivity engine. Liquidations will now fire automatically on-chain.

### 4. Run the frontend

```bash
cd ../frontend
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Connect your Somnia testnet wallet.

---

## Environment Variables

| Variable | Where used | Description |
|---|---|---|
| `PRIVATE_KEY` | `contracts/.env` | Deployer wallet private key |
| `SOMNIA_RPC_URL` | `contracts/.env` | Somnia RPC endpoint (defaults to `https://dream-rpc.somnia.network`) |
| `LIQUIDATOR_HANDLER_ADDRESS` | `setupSubscriptions.ts` | Address of the deployed `LiquidatorHandler` |

---

## Deployed Contracts (Somnia Testnet)

Chain ID: **50312** · RPC: `https://dream-rpc.somnia.network`

| Contract | Address |
|---|---|
| USDC (MockERC20) | `0xD3D7217045aDf0bF47A3e2C074E05c5F079E4F0e` |
| USDT (MockERC20) | `0xd0C19F2CFeC6ad7daFd6DC59bA355f85c465D00E` |
| SHIB (MockERC20) | `0xc312E018Ce44E92C6872f1EC09405f2890e66c8B` |
| WETH (MockERC20) | `0x000E1720De97B76adC8BcfA9aC0b399AE99bad33` |
| MockOracle | `0xE9Fffa888711F7A28e746443fC7784d3E7CA3569` |
| MockSwapRouter | `0x3F69e349A799566D1b26035EF7A810D8db154A00` |
| PoolManager | `0xcd389669Fc547c36172A56611b6692dA6f8e92fB` |
| ShortMarket | `0x1C27C7ec3e946c1b50608995846e4ED2e72bDCda` |
| AutomationVault | `0x305f0e03A81fcE7818c118142322bE6285ab5609` |
| LiquidatorHandler | `0x48Beb45001e46dc21776Eb9c39DB54EB15Bcc5d9` |

Deployed by `0xC4E87Cb849E4Bdbf5Ce8cC2a902a5F9E6ba14D42`. Explorer: [Shannon Explorer](https://shannon-explorer.somnia.network)

---

## Testnet

OSM is deployed on the **Somnia testnet**.

- RPC: `https://dream-rpc.somnia.network`
- Solidity: `^0.8.20` / `^0.8.30`
- Toolchain: Hardhat + `@nomicfoundation/hardhat-toolbox`

---

## Key Differentiators

**Split collateral across markets** — allocate one USDC deposit to multiple short positions simultaneously. No other DeFi protocol supports this today.

**Positions can never be blocked** — the protocol is code. No operator can freeze or close your position as centralised exchanges can.

**Liquidity gating** — a short can only be opened when the backing pool has sufficient funds. No phantom or under-collateralised positions.

**Instant reactive liquidation** — Somnia's reactivity engine closes unsafe positions in the same block the price moves. LP capital is never left exposed.

---

## License

MIT

---

*Built on [Somnia](https://somnia.network) · Submitted to [Dora Hacks](https://dorahacks.io)*
