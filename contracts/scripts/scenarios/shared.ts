import { ethers } from "hardhat";
import addresses from "../../deployed-addresses.json";

export const ADDR = addresses as Record<string, string>;

const ERC20_ABI = [
  "function approve(address spender, uint256 amount) external returns (bool)",
  "function balanceOf(address account) external view returns (uint256)",
  "function transfer(address to, uint256 amount) external returns (bool)",
  "function mint(address to, uint256 amount) external",
];

const ORACLE_ABI = [
  "function updatePrice(address token, uint256 newPrice) external",
  "function getPrice(address token) external view returns (uint256)",
];

const POOL_ABI = [
  "function deposit(address token, uint256 amount) external",
  "function withdraw(address token, uint256 amount) external",
  "function totalDeposits(address token) external view returns (uint256)",
  "function totalBorrowed(address token) external view returns (uint256)",
  "function approveToken(address token, bool status) external",
];

const MARKET_ABI = [
  "function depositCollateral(uint256 amount) external",
  "function withdrawCollateral(uint256 amount) external",
  "function openShort(address token, uint256 borrowAmount, uint256 lockUsdcAmount) external",
  "function closeShort(uint256 posId) external",
  "function liquidatePosition(uint256 posId) external",
  "function positions(uint256 posId) external view returns (address user, address borrowToken, uint256 borrowAmount, uint256 lockedUsdc, uint256 heldUsdt, bool isActive)",
  "function usdcDeposits(address user) external view returns (uint256)",
  "function nextPositionId() external view returns (uint256)",
  "function getAvailableCapacity(address user) external view returns (uint256)",
];

const VAULT_ABI = [
  "function openShortWithRules(address borrowToken, uint256 borrowAmount, uint256 lockUsdcAmount, uint256 tpPrice, uint256 slPrice) external",
  "function triggerAutomation(uint256 posId) external",
  "function rules(uint256 posId) external view returns (address user, uint256 tpPrice, uint256 slPrice)",
];

export async function getContracts(signer: ethers.Signer) {
  return {
    usdc:  new ethers.Contract(ADDR.USDC,  ERC20_ABI,  signer),
    usdt:  new ethers.Contract(ADDR.USDT,  ERC20_ABI,  signer),
    shib:  new ethers.Contract(ADDR.SHIB,  ERC20_ABI,  signer),
    weth:  new ethers.Contract(ADDR.WETH,  ERC20_ABI,  signer),
    oracle:  new ethers.Contract(ADDR.ORACLE,      ORACLE_ABI, signer),
    pool:    new ethers.Contract(ADDR.POOL_MANAGER, POOL_ABI,  signer),
    market:  new ethers.Contract(ADDR.SHORT_MARKET, MARKET_ABI, signer),
    vault:   new ethers.Contract(ADDR.AUTOMATION_VAULT, VAULT_ABI, signer),
  };
}

export const p6 = (n: number) => BigInt(Math.round(n * 1e6));
export const f6 = (v: bigint, dp = 4) => (Number(v) / 1e6).toFixed(dp);

export async function logPosition(market: ethers.Contract, posId: number) {
  const p = await market.positions(posId);
  console.log(`  Pos #${posId}: active=${p.isActive} borrowAmt=${f6(p.borrowAmount)} heldUSDT=${f6(p.heldUsdt)} lockedUSDC=${f6(p.lockedUsdc)}`);
}
