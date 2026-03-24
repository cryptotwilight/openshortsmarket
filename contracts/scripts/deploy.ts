import { ethers } from "hardhat";

async function main() {
  const [deployer] = await ethers.getSigners();
  console.log("Deploying contracts with account:", deployer.address);

  // Deploy Mock USDC
  const MockERC20 = await ethers.getContractFactory("MockERC20");
  const usdc = await MockERC20.deploy("USD Coin", "USDC", 6);
  await usdc.waitForDeployment();
  console.log("USDC deployed to:", await usdc.getAddress());

  // Deploy Mock USDT
  const usdt = await MockERC20.deploy("Tether", "USDT", 6);
  await usdt.waitForDeployment();
  console.log("USDT deployed to:", await usdt.getAddress());

  // Deploy Mock Oracle
  const MockOracle = await ethers.getContractFactory("MockOracle");
  const oracle = await MockOracle.deploy();
  await oracle.waitForDeployment();
  console.log("Oracle deployed to:", await oracle.getAddress());

  // Deploy Mock Swap Router
  const MockSwapRouter = await ethers.getContractFactory("MockSwapRouter");
  const router = await MockSwapRouter.deploy(await oracle.getAddress());
  await router.waitForDeployment();
  console.log("SwapRouter deployed to:", await router.getAddress());

  // Deploy PoolManager
  const PoolManager = await ethers.getContractFactory("PoolManager");
  const poolManager = await PoolManager.deploy();
  await poolManager.waitForDeployment();
  console.log("PoolManager deployed to:", await poolManager.getAddress());

  // Deploy ShortMarket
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

  // Set market in poolManager
  await poolManager.setShortMarket(await market.getAddress());
  console.log("Set ShortMarket in PoolManager");

  // Deploy AutomationVault
  const AutomationVault = await ethers.getContractFactory("AutomationVault");
  const vault = await AutomationVault.deploy(await market.getAddress(), await oracle.getAddress());
  await vault.waitForDeployment();
  console.log("AutomationVault deployed to:", await vault.getAddress());

  // Deploy LiquidatorHandler (Reactivity Contract)
  const LiquidatorHandler = await ethers.getContractFactory("LiquidatorHandler");
  const handler = await LiquidatorHandler.deploy(await market.getAddress(), await vault.getAddress());
  await handler.waitForDeployment();
  console.log("LiquidatorHandler (Reactivity) deployed to:", await handler.getAddress());

  // Mint funds to target wallet
  const targetWallet = "0xF5586BC9E2784e468020ffdD526A3696D406ac86";
  const mintAmount = ethers.parseUnits("100000", 6); // 100,000 tokens (6 decimals)
  
  await usdc.mint(targetWallet, mintAmount);
  console.log(`Minted 100,000 USDC to ${targetWallet}`);
  
  await usdt.mint(targetWallet, mintAmount);
  console.log(`Minted 100,000 USDT to ${targetWallet}`);

  console.log("\n=================================");
  console.log("Deployment Successful!");
  console.log("Please run setupSubscriptions.ts using LIQUIDATOR_HANDLER_ADDRESS =", await handler.getAddress());
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
