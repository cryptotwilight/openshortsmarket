// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title DIAOracleAdapter
 * @notice Wraps DIA Oracle V2 on Somnia testnet and exposes the same
 *         getPrice(address) / updatePrice(address, uint256) interface
 *         that ShortMarket and MockSwapRouter expect.
 *
 * DIA price format : 8 decimal places  ($1.00  = 100_000_000)
 * OSM price format : 6 decimal places  ($1.00  = 1_000_000)
 *
 * Conversion: OSM price = DIA price / 100
 *
 * Priority:
 *   1. DIA on-chain feed (live, auto-updates every ~120s or 0.5% deviation)
 *   2. Manual fallback price set by owner (used for tokens without a DIA feed,
 *      e.g. SHIB – updated externally by oracle-service.mjs via CoinGecko)
 */

interface IDIAOracleV2 {
    function getValue(string calldata key)
        external view
        returns (uint128 latestPrice, uint128 timestampOfLatestPrice);
}

contract DIAOracleAdapter {
    // DIA Oracle V2 on Somnia testnet
    IDIAOracleV2 public constant DIA =
        IDIAOracleV2(0x9206296Ea3aEE3E6bdC07F7AaeF14DfCf33d865D);

    address public owner;

    // token address → DIA key string, e.g. WETH → "ETH/USD"
    mapping(address => string)  public diaKeys;
    // token address → manual 6-decimal price (fallback / tokens without DIA feed)
    mapping(address => uint256) public fallbackPrices;

    event PriceUpdated(address indexed token, uint256 newPrice, bool fromDIA);
    event DiaKeySet(address indexed token, string key);
    event FallbackPriceSet(address indexed token, uint256 price);

    modifier onlyOwner() {
        require(msg.sender == owner, "Not owner");
        _;
    }

    constructor() {
        owner = msg.sender;
    }

    // ── Owner config ──────────────────────────────────────────────────────────

    function setDiaKey(address token, string calldata key) external onlyOwner {
        diaKeys[token] = key;
        emit DiaKeySet(token, key);
    }

    /// @dev Used by oracle-service.mjs for tokens without a DIA feed (e.g. SHIB).
    ///      Also used to seed stable-coin prices (USDC/USDT = 1_000_000).
    function updatePrice(address token, uint256 price6dec) external onlyOwner {
        fallbackPrices[token] = price6dec;
        emit FallbackPriceSet(token, price6dec);
        emit PriceUpdated(token, price6dec, false);
    }

    // ── Price read ────────────────────────────────────────────────────────────

    /**
     * @notice Returns the current price in 6-decimal USD format.
     *         Prefers live DIA feed; falls back to manual price if feed is
     *         unavailable or returns zero.
     */
    function getPrice(address token) external view returns (uint256) {
        string memory key = diaKeys[token];
        if (bytes(key).length > 0) {
            (uint128 rawPrice, ) = DIA.getValue(key);
            if (rawPrice > 0) {
                // 8-decimal → 6-decimal
                return uint256(rawPrice) / 100;
            }
        }
        return fallbackPrices[token];
    }

    /**
     * @notice Returns raw DIA price (8 decimals) plus timestamp for a key.
     *         Useful for UI display / debugging.
     */
    function getDIARaw(string calldata key)
        external view
        returns (uint128 price, uint128 ts)
    {
        return DIA.getValue(key);
    }
}
