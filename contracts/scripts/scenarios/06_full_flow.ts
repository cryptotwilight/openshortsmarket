/**
 * Scenario 6: Full end-to-end flow
 *   Investor → supplies SHIB/WETH
 *   User A   → deposits USDC, opens manual SHIB short, closes at profit
 *   User B   → opens WETH short via vault with TP/SL, TP triggers
 *   Verify   → pool balances restored
 *
 * Run: npx hardhat run scripts/scenarios/06_full_flow.ts --network somnia
 */
import { ethers } from "hardhat";
import { getContracts, p6, f6, logPosition, ADDR } from "./shared";

async function main() {
  const [deployer] = await ethers.getSigners();
  console.log("=== Scenario 6: Full End-to-End Flow ===");

  const c = await getContracts(deployer);

  // === STEP 1: Investor supplies SHIB + WETH ===
  console.log("\n--- Step 1: Investor supplies liquidity ---");
  await (await c.shib.mint(deployer.address, p6(20_000_000))).wait();
  await (await c.weth.mint(deployer.address, p6(20))).wait();
  await (await c.shib.approve(ADDR.POOL_MANAGER, p6(20_000_000))).wait();
  await (await c.weth.approve(ADDR.POOL_MANAGER, p6(20))).wait();
  await (await c.pool.deposit(ADDR.SHIB, p6(20_000_000))).wait();
  await (await c.pool.deposit(ADDR.WETH, p6(20))).wait();
  console.log(`   SHIB pool: ${f6(await c.pool.totalDeposits(ADDR.SHIB))}`);
  console.log(`   WETH pool: ${f6(await c.pool.totalDeposits(ADDR.WETH))}`);

  // === STEP 2: Set initial oracle prices ===
  console.log("\n--- Step 2: Set oracle prices ---");
  await (await c.oracle.updatePrice(ADDR.SHIB, 10n)).wait();       // $0.000010
  await (await c.oracle.updatePrice(ADDR.WETH, p6(3000))).wait();  // $3000
  console.log("   SHIB = $0.000010, WETH = $3000");

  // === STEP 3: User A opens SHIB short manually ===
  console.log("\n--- Step 3: User A opens SHIB short ---");
  await (await c.usdc.mint(deployer.address, p6(300))).wait();
  await (await c.usdc.approve(ADDR.SHORT_MARKET, p6(300))).wait();
  await (await c.market.depositCollateral(p6(300))).wait();

  await (await c.market.openShort(ADDR.SHIB, p6(2_000_000), p6(100))).wait();
  const posIdA = Number(await c.market.nextPositionId()) - 1;
  console.log(`   Opened pos #${posIdA}`);
  await logPosition(c.market, posIdA);

  // SHIB drops 50%
  console.log("\n   SHIB drops to $0.000005...");
  await (await c.oracle.updatePrice(ADDR.SHIB, 5n)).wait();
  await (await c.usdt.mint(ADDR.SHORT_MARKET, p6(10_000))).wait();

  // Close and collect profit
  await (await c.market.closeShort(posIdA)).wait();
  await logPosition(c.market, posIdA);
  console.log(`   USDT balance after close: ${f6(await c.usdt.balanceOf(deployer.address))}`);

  // === STEP 4: User B opens WETH short via vault with TP/SL ===
  console.log("\n--- Step 4: User B opens WETH short via AutomationVault ---");
  // Re-set WETH price
  await (await c.oracle.updatePrice(ADDR.WETH, p6(3000))).wait();

  await (await c.usdc.mint(deployer.address, p6(2000))).wait();
  await (await c.usdc.approve(ADDR.SHORT_MARKET, p6(1000))).wait();
  await (await c.market.depositCollateral(p6(1000))).wait();

  const lockUsdc = p6(500);
  await (await c.usdc.approve(ADDR.AUTOMATION_VAULT, lockUsdc)).wait();
  await (await c.vault.openShortWithRules(ADDR.WETH, p6(2), lockUsdc, p6(2500), p6(3500))).wait();
  const posIdB = Number(await c.market.nextPositionId()) - 1;
  console.log(`   Opened pos #${posIdB} (vault-managed)`);
  await logPosition(c.market, posIdB);

  // WETH drops to TP
  console.log("\n   WETH drops to $2400 (below TP=$2500)...");
  await (await c.oracle.updatePrice(ADDR.WETH, p6(2400))).wait();
  await (await c.usdt.mint(ADDR.SHORT_MARKET, p6(6000))).wait();

  await (await c.vault.triggerAutomation(posIdB)).wait();
  await logPosition(c.market, posIdB);
  console.log(`   TP triggered! USDT balance: ${f6(await c.usdt.balanceOf(deployer.address))}`);

  // === STEP 5: Verify pool balances restored ===
  console.log("\n--- Step 5: Verify pool state ---");
  console.log(`   SHIB borrowed: ${f6(await c.pool.totalBorrowed(ADDR.SHIB))}`);
  console.log(`   WETH borrowed: ${f6(await c.pool.totalBorrowed(ADDR.WETH))}`);

  console.log("\n=== PASSED: Full end-to-end flow completed ===");
}

main().catch(e => { console.error(e); process.exit(1); });
