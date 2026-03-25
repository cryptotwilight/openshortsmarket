import { ethers } from "hardhat";
import * as fs from "fs";
import * as path from "path";

// DIA Oracle V2 on Somnia testnet (read-only, already deployed by DIA)
const DIA_ORACLE = "0x9206296Ea3aEE3E6bdC07F7AaeF14DfCf33d865D";

async function main() {
  const [deployer] = await ethers.getSigners();
  console.log("Deploying contracts with account:", deployer.address);
  console.log("Balance:", ethers.formatEther(await ethers.provider.getBalance(deployer.address)), "SOMI");

  const MockERC20 = await ethers.getContractFactory("MockERC20");

  // --- Stablecoins ---
  const usdc = await MockERC20.deploy("USD Coin", "USDC", 6);
  await usdc.waitForDeployment();
  console.log("USDC deployed to:", await usdc.getAddress());

  const usdt = await MockERC20.deploy("Tether", "USDT", 6);
  await usdt.waitForDeployment();
  console.log("USDT deployed to:", await usdt.getAddress());

  // --- Test tokens (6 decimals for clean oracle math) ---
  const shib = await MockERC20.deploy("Shiba Inu", "SHIB", 6);
  await shib.waitForDeployment();
  console.log("SHIB deployed to:", await shib.getAddress());

  const weth = await MockERC20.deploy("Wrapped Ether", "WETH", 6);
  await weth.waitForDeployment();
  console.log("WETH deployed to:", await weth.getAddress());

  // --- DIA Oracle Adapter ---
  // Wraps DIA Oracle V2; converts 8-decimal DIA prices → 6-decimal OSM prices.
  // WETH reads live from DIA ("ETH/USD"). SHIB uses manual fallback (oracle-service.mjs).
  const DIAOracleAdapter = await ethers.getContractFactory("DIAOracleAdapter");
  const oracle = await DIAOracleAdapter.deploy();
  await oracle.waitForDeployment();
  console.log("DIAOracleAdapter deployed to:", await oracle.getAddress());

  // Stablecoins: fixed $1.00 (6-decimal: 1_000_000)
  await oracle.updatePrice(await usdc.getAddress(), 1_000_000n);
  await oracle.updatePrice(await usdt.getAddress(), 1_000_000n);

  // WETH: route through DIA live feed "ETH/USD"
  await oracle.setDiaKey(await weth.getAddress(), "ETH/USD");

  // SHIB: no DIA feed on testnet — seed with CoinGecko price, oracle-service.mjs keeps it live
  // $0.000014 ≈ current SHIB price (6-decimal: 14)
  await oracle.updatePrice(await shib.getAddress(), 14n);

  console.log("DIA Oracle Adapter configured (WETH → ETH/USD live, SHIB → CoinGecko fallback)");

  // --- Swap Router ---
  const MockSwapRouter = await ethers.getContractFactory("MockSwapRouter");
  const router = await MockSwapRouter.deploy(await oracle.getAddress());
  await router.waitForDeployment();
  console.log("SwapRouter deployed to:", await router.getAddress());

  // --- PoolManager ---
  const PoolManager = await ethers.getContractFactory("PoolManager");
  const poolManager = await PoolManager.deploy();
  await poolManager.waitForDeployment();
  console.log("PoolManager deployed to:", await poolManager.getAddress());

  // --- ShortMarket ---
  const ShortMarket = await ethers.getContractFactory("ShortMarket");
  const market = await ShortMarket.deploy(
    await usdc.getAddress(),
    await usdt.getAddress(),
    await poolManager.getAddress(),
    await oracle.getAddress(),
    await router.getAddress()
  );
  await market.waitForDeployment();
  console.log("ShortMarket deployed to:", await market.getAddress());

  // Wire PoolManager -> ShortMarket
  await poolManager.setShortMarket(await market.getAddress());
  console.log("Set ShortMarket in PoolManager");

  // Approve SHIB and WETH as borrowable tokens
  await poolManager.approveToken(await shib.getAddress(), true);
  await poolManager.approveToken(await weth.getAddress(), true);
  console.log("Approved SHIB and WETH in PoolManager");

  // --- AutomationVault ---
  const AutomationVault = await ethers.getContractFactory("AutomationVault");
  const vault = await AutomationVault.deploy(await market.getAddress(), await oracle.getAddress());
  await vault.waitForDeployment();
  console.log("AutomationVault deployed to:", await vault.getAddress());

  // --- LiquidatorHandler ---
  const LiquidatorHandler = await ethers.getContractFactory("LiquidatorHandler");
  const handler = await LiquidatorHandler.deploy(await market.getAddress(), await vault.getAddress());
  await handler.waitForDeployment();
  console.log("LiquidatorHandler deployed to:", await handler.getAddress());

  // --- Mint test funds ---
  const targetWallet = "0xF5586BC9E2784e468020ffdD526A3696D406ac86";
  const stableAmount = ethers.parseUnits("100000", 6);
  const tokenAmount  = ethers.parseUnits("10000000", 6);

  await usdc.mint(targetWallet, stableAmount);
  await usdt.mint(targetWallet, stableAmount);
  await shib.mint(targetWallet, tokenAmount);
  await weth.mint(targetWallet, ethers.parseUnits("100", 6));
  console.log(`Minted test funds to ${targetWallet}`);

  // Seed deployer + PoolManager
  await shib.mint(deployer.address, tokenAmount);
  await weth.mint(deployer.address, ethers.parseUnits("100", 6));
  console.log("Minted SHIB/WETH to deployer for pool seeding");

  const seedShib = ethers.parseUnits("5000000", 6);
  const seedWeth = ethers.parseUnits("50", 6);
  await shib.approve(await poolManager.getAddress(), seedShib);
  await poolManager.deposit(await shib.getAddress(), seedShib);
  await weth.approve(await poolManager.getAddress(), seedWeth);
  await poolManager.deposit(await weth.getAddress(), seedWeth);
  console.log("Seeded PoolManager with initial SHIB and WETH liquidity");

  // --- Write addresses ---
  const addresses = {
    USDC:               await usdc.getAddress(),
    USDT:               await usdt.getAddress(),
    SHIB:               await shib.getAddress(),
    WETH:               await weth.getAddress(),
    ORACLE:             await oracle.getAddress(),    // DIAOracleAdapter
    DIA_ORACLE:         DIA_ORACLE,                   // DIA V2 (read-only reference)
    SWAP_ROUTER:        await router.getAddress(),
    POOL_MANAGER:       await poolManager.getAddress(),
    SHORT_MARKET:       await market.getAddress(),
    AUTOMATION_VAULT:   await vault.getAddress(),
    LIQUIDATOR_HANDLER: await handler.getAddress(),
    DEPLOYER:           deployer.address,
    CHAIN_ID:           50312,
    NETWORK:            "somnia-testnet",
  };

  const outPath = path.join(__dirname, "../deployed-addresses.json");
  fs.writeFileSync(outPath, JSON.stringify(addresses, null, 2));
  console.log("\n=================================");
  console.log("Deployment Successful!");
  console.log("Addresses written to:", outPath);
  console.log("\nDeployed addresses:");
  console.log(JSON.stringify(addresses, null, 2));
  console.log("\nStart oracle service:");
  console.log("  node scripts/oracle-service.mjs");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
