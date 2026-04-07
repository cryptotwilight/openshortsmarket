/**
 * Scenario 4: Open short via AutomationVault with TP/SL, trigger take-profit
 * Run: npx hardhat run scripts/scenarios/04_automation_vault_tp.ts --network somnia
 */
import { ethers } from "hardhat";
import { getContracts, p6, f6, logPosition, ADDR } from "./shared";

async function main() {
  const [signer] = await ethers.getSigners();
  console.log("=== Scenario 4: AutomationVault — TP Triggered ===");
  console.log("User:", signer.address);

  const c = await getContracts(signer);

  // ---- 1. Seed WETH pool ----
  console.log("\n1. Seeding WETH pool...");
  await (await c.weth.mint(signer.address, p6(10))).wait();
  await (await c.weth.approve(ADDR.POOL_MANAGER, p6(10))).wait();
  await (await c.pool.deposit(ADDR.WETH, p6(10))).wait();

  // ---- 2. Set WETH price to $3000 ----
  console.log("\n2. Setting WETH price to $3000...");
  await (await c.oracle.updatePrice(ADDR.WETH, p6(3000))).wait();

  // ---- 3. Deposit USDC collateral to ShortMarket ----
  const collateral = p6(1000);
  console.log("\n3. Depositing $1000 USDC collateral...");
  await (await c.usdc.mint(signer.address, collateral)).wait();
  await (await c.usdc.approve(ADDR.SHORT_MARKET, collateral)).wait();
  await (await c.market.depositCollateral(collateral)).wait();

  // AutomationVault needs USDC approval to lock collateral on our behalf
  const lockUsdc = p6(500);
  console.log("\n4. Approving AutomationVault for locked USDC...");
  await (await c.usdc.mint(signer.address, lockUsdc)).wait();
  await (await c.usdc.approve(ADDR.AUTOMATION_VAULT, lockUsdc)).wait();

  // ---- 5. Open short with TP=$2500, SL=$3500 ----
  const borrowAmt = p6(1); // 1 WETH
  const tpPrice   = p6(2500);
  const slPrice   = p6(3500);
  console.log("\n5. Opening short via AutomationVault (TP=$2500, SL=$3500)...");
  const openTx = await c.vault.openShortWithRules(ADDR.WETH, borrowAmt, lockUsdc, tpPrice, slPrice);
  await openTx.wait();
  const posId = Number(await c.market.nextPositionId()) - 1;
  console.log(`   Position #${posId} opened (vault-managed)`);

  const rule = await c.vault.rules(posId);
  console.log(`   Rule: user=${rule.user.slice(0,8)}… TP=$${f6(rule.tpPrice)} SL=$${f6(rule.slPrice)}`);
  await logPosition(c.market, posId);

  // ---- 6. Drop price to $2400 (below TP) ----
  console.log("\n6. Dropping WETH price to $2400 (below TP=$2500)...");
  await (await c.oracle.updatePrice(ADDR.WETH, p6(2400))).wait();

  // Mint USDT to ShortMarket for payout
  await (await c.usdt.mint(ADDR.SHORT_MARKET, p6(3000))).wait();

  // ---- 7. Trigger automation ----
  console.log("\n7. Triggering automation (TP close)...");
  const trigTx = await c.vault.triggerAutomation(posId);
  await trigTx.wait();
  console.log(`   Automation triggered (tx: ${trigTx.hash.slice(0,10)}…)`);
  await logPosition(c.market, posId);

  const usdtBal = await c.usdt.balanceOf(signer.address);
  console.log(`   USDT balance: ${f6(usdtBal)}`);

  console.log("\n=== PASSED: TP triggered via AutomationVault ===");
}

main().catch(e => { console.error(e); process.exit(1); });
