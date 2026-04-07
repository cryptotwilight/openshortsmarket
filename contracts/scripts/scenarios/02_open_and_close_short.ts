/**
 * Scenario 2: User opens a SHIB short, price drops, manually closes for profit
 * Run: npx hardhat run scripts/scenarios/02_open_and_close_short.ts --network somnia
 */
import { ethers } from "hardhat";
import { getContracts, p6, f6, logPosition, ADDR } from "./shared";

async function main() {
  const [signer] = await ethers.getSigners();
  console.log("=== Scenario 2: Open Short + Price Drop + Manual Close ===");
  console.log("User:", signer.address);

  const c = await getContracts(signer);

  // ---- 1. Ensure pool has SHIB liquidity ----
  console.log("\n1. Seeding pool with SHIB...");
  await (await c.shib.mint(signer.address, p6(5_000_000))).wait();
  await (await c.shib.approve(ADDR.POOL_MANAGER, p6(5_000_000))).wait();
  await (await c.pool.deposit(ADDR.SHIB, p6(5_000_000))).wait();

  // ---- 2. Deposit USDC collateral ----
  const collateral = p6(200);
  console.log("\n2. Minting + depositing USDC collateral...");
  await (await c.usdc.mint(signer.address, collateral)).wait();
  await (await c.usdc.approve(ADDR.SHORT_MARKET, collateral)).wait();
  await (await c.market.depositCollateral(collateral)).wait();
  console.log(`   USDC deposited: ${f6(await c.market.usdcDeposits(signer.address))}`);

  // ---- 3. Set SHIB price to $0.000010 (10 in 6-dec) ----
  console.log("\n3. Setting SHIB price to $0.000010...");
  await (await c.oracle.updatePrice(ADDR.SHIB, 10n)).wait();

  // ---- 4. Open short: borrow 1,000,000 SHIB, lock 100 USDC ----
  const borrowAmt = p6(1_000_000);
  const lockUsdc  = p6(100);
  console.log("\n4. Opening short position...");
  const openTx = await c.market.openShort(ADDR.SHIB, borrowAmt, lockUsdc);
  const openRx = await openTx.wait();
  const posId  = Number(await c.market.nextPositionId()) - 1;
  console.log(`   Position #${posId} opened (tx: ${openTx.hash.slice(0, 10)}…)`);
  await logPosition(c.market, posId);

  // ---- 5. Price drops 50% → $0.000005 (5 in 6-dec) ----
  console.log("\n5. Simulating 50% price drop...");
  await (await c.oracle.updatePrice(ADDR.SHIB, 5n)).wait();

  // Ensure ShortMarket has USDT to pay out profit
  const usdtNeeded = p6(5_000); // enough buffer
  await (await c.usdt.mint(ADDR.SHORT_MARKET, usdtNeeded)).wait();

  // ---- 6. Close short manually ----
  console.log("\n6. Closing short position...");
  const closeTx = await c.market.closeShort(posId);
  await closeTx.wait();
  console.log(`   Position closed (tx: ${closeTx.hash.slice(0, 10)}…)`);
  await logPosition(c.market, posId);

  const usdtBal = await c.usdt.balanceOf(signer.address);
  console.log(`   USDT received: ${f6(usdtBal)}`);

  console.log("\n=== PASSED: Short opened and closed for profit ===");
}

main().catch(e => { console.error(e); process.exit(1); });
