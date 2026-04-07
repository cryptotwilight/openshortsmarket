/**
 * Scenario 5: AutomationVault — Stop-Loss triggered on price pump
 * Run: npx hardhat run scripts/scenarios/05_automation_vault_sl.ts --network somnia
 */
import { ethers } from "hardhat";
import { getContracts, p6, f6, logPosition, ADDR } from "./shared";

async function main() {
  const [signer] = await ethers.getSigners();
  console.log("=== Scenario 5: AutomationVault — SL Triggered ===");
  console.log("User:", signer.address);

  const c = await getContracts(signer);

  // Seed SHIB pool
  await (await c.shib.mint(signer.address, p6(10_000_000))).wait();
  await (await c.shib.approve(ADDR.POOL_MANAGER, p6(10_000_000))).wait();
  await (await c.pool.deposit(ADDR.SHIB, p6(10_000_000))).wait();

  // Set SHIB price to $0.000010
  await (await c.oracle.updatePrice(ADDR.SHIB, 10n)).wait();

  // Deposit collateral
  await (await c.usdc.mint(signer.address, p6(500))).wait();
  await (await c.usdc.approve(ADDR.SHORT_MARKET, p6(500))).wait();
  await (await c.market.depositCollateral(p6(500))).wait();

  // Approve vault
  const lockUsdc = p6(200);
  await (await c.usdc.mint(signer.address, lockUsdc)).wait();
  await (await c.usdc.approve(ADDR.AUTOMATION_VAULT, lockUsdc)).wait();

  console.log("\nOpening SHIB short via vault (TP=$0.000005, SL=$0.000015)...");
  const tpPrice = 5n;  // $0.000005
  const slPrice = 15n; // $0.000015
  const openTx  = await c.vault.openShortWithRules(ADDR.SHIB, p6(1_000_000), lockUsdc, tpPrice, slPrice);
  await openTx.wait();
  const posId = Number(await c.market.nextPositionId()) - 1;
  console.log(`Position #${posId} opened`);
  await logPosition(c.market, posId);

  // Price pumps above SL
  console.log("\nPumping SHIB to $0.000020 (above SL=$0.000015)...");
  await (await c.oracle.updatePrice(ADDR.SHIB, 20n)).wait();

  await (await c.usdt.mint(ADDR.SHORT_MARKET, p6(200))).wait();

  console.log("Triggering SL automation...");
  const trigTx = await c.vault.triggerAutomation(posId);
  await trigTx.wait();
  console.log(`SL triggered (tx: ${trigTx.hash.slice(0,10)}…)`);
  await logPosition(c.market, posId);

  console.log("\n=== PASSED: Stop-loss triggered via AutomationVault ===");
}

main().catch(e => { console.error(e); process.exit(1); });
