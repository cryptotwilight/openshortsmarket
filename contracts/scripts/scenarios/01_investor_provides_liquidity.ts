/**
 * Scenario 1: Investor provides SHIB and WETH liquidity to PoolManager
 * Run: npx hardhat run scripts/scenarios/01_investor_provides_liquidity.ts --network somnia
 */
import { ethers } from "hardhat";
import { getContracts, p6, f6, ADDR } from "./shared";

async function main() {
  const [signer] = await ethers.getSigners();
  console.log("=== Scenario 1: Investor Provides Liquidity ===");
  console.log("Investor:", signer.address);

  const c = await getContracts(signer);

  // Mint SHIB + WETH to investor (deployer can mint)
  const shibAmount = p6(10_000_000); // 10M SHIB
  const wethAmount = p6(5);          // 5 WETH

  console.log("\n1. Minting test tokens...");
  await (await c.shib.mint(signer.address, shibAmount)).wait();
  await (await c.weth.mint(signer.address, wethAmount)).wait();
  console.log(`   SHIB balance: ${f6(await c.shib.balanceOf(signer.address))}`);
  console.log(`   WETH balance: ${f6(await c.weth.balanceOf(signer.address))}`);

  console.log("\n2. Approving PoolManager...");
  await (await c.shib.approve(ADDR.POOL_MANAGER, shibAmount)).wait();
  await (await c.weth.approve(ADDR.POOL_MANAGER, wethAmount)).wait();

  console.log("\n3. Depositing SHIB...");
  await (await c.pool.deposit(ADDR.SHIB, shibAmount)).wait();
  console.log(`   Pool SHIB total: ${f6(await c.pool.totalDeposits(ADDR.SHIB))}`);

  console.log("\n4. Depositing WETH...");
  await (await c.pool.deposit(ADDR.WETH, wethAmount)).wait();
  console.log(`   Pool WETH total: ${f6(await c.pool.totalDeposits(ADDR.WETH))}`);

  console.log("\n=== PASSED: Investor supplied liquidity to both pools ===");
}

main().catch(e => { console.error(e); process.exit(1); });
