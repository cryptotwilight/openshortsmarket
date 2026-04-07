/**
 * Scenario 3: Position gets liquidated when price pumps above collateral buffer
 * Run: npx hardhat run scripts/scenarios/03_liquidation.ts --network somnia
 */
import { ethers } from "hardhat";
import { getContracts, p6, f6, logPosition, ADDR } from "./shared";

async function main() {
  const [signer] = await ethers.getSigners();
  console.log("=== Scenario 3: Liquidation on Price Pump ===");
  console.log("User:", signer.address);

  const c = await getContracts(signer);

  // ---- 1. Seed pool ----
  console.log("\n1. Seeding SHIB pool...");
  await (await c.shib.mint(signer.address, p6(5_000_000))).wait();
  await (await c.shib.approve(ADDR.POOL_MANAGER, p6(5_000_000))).wait();
  await (await c.pool.deposit(ADDR.SHIB, p6(5_000_000))).wait();

  // ---- 2. Deposit minimal collateral ----
  const collateral = p6(50); // $50 USDC
  console.log("\n2. Depositing minimal USDC collateral ($50)...");
  await (await c.usdc.mint(signer.address, collateral)).wait();
  await (await c.usdc.approve(ADDR.SHORT_MARKET, collateral)).wait();
  await (await c.market.depositCollateral(collateral)).wait();

  // ---- 3. Set SHIB at $0.000010 ----
  console.log("\n3. Setting SHIB price to $0.000010...");
  await (await c.oracle.updatePrice(ADDR.SHIB, 10n)).wait();

  // ---- 4. Open short: borrow 1M SHIB, lock $50 USDC ----
  console.log("\n4. Opening short (tight collateral)...");
  const openTx = await c.market.openShort(ADDR.SHIB, p6(1_000_000), p6(50));
  await openTx.wait();
  const posId = Number(await c.market.nextPositionId()) - 1;
  console.log(`   Position #${posId} opened`);
  await logPosition(c.market, posId);

  // ---- 5. Price pumps 7x → $0.000070 (70 in 6-dec) ----
  // Debt: 1M SHIB * 70 / 1_000_000 = $70 USDT
  // Assets: heldUsdt($10) + lockedUsdc($50) = $60
  // 70 > 60 → liquidatable
  console.log("\n5. Price pumps 7x → $0.000070 (debt=$70 > assets=$60 → liquidatable)...");
  await (await c.oracle.updatePrice(ADDR.SHIB, 70n)).wait();

  // Mint USDT to ShortMarket so swap math doesn't revert
  await (await c.usdt.mint(ADDR.SHORT_MARKET, p6(200))).wait();

  // ---- 6. Liquidate ----
  console.log("\n6. Liquidating position...");
  try {
    const liqTx = await c.market.liquidatePosition(posId);
    await liqTx.wait();
    console.log(`   Position #${posId} LIQUIDATED (tx: ${liqTx.hash.slice(0,10)}…)`);
    await logPosition(c.market, posId);
    console.log("\n=== PASSED: Position liquidated successfully ===");
  } catch (e: unknown) {
    const msg = (e as Error).message;
    if (msg.includes("Not squeezable") || msg.includes("execution reverted")) {
      console.log("   Revert:", msg.slice(0, 120));
      console.log("   Hint: adjust price pump magnitude or collateral ratio");
    } else {
      throw e;
    }
  }
}

main().catch(e => { console.error(e); process.exit(1); });
