// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import { SomniaEventHandler } from "@somnia-chain/reactivity-contracts/contracts/SomniaEventHandler.sol";
import "./ShortMarket.sol";
import "./AutomationVault.sol";

contract LiquidatorHandler is SomniaEventHandler {
    ShortMarket public market;
    AutomationVault public vault;

    constructor(address _market, address _vault) {
        market = ShortMarket(_market);
        vault = AutomationVault(_vault);
    }

    function _onEvent(
        address /* emitter */,
        bytes32[] calldata /* eventTopics */,
        bytes calldata /* data */
    ) internal override {
        // Iterate over open positions to see if we can trigger liquidations or automation
        uint256 nextId = market.nextPositionId();

        for (uint256 i = 0; i < nextId; i++) {
            (, address token, uint256 borrowAmount, uint256 locked, uint256 held, bool isActive) = market.positions(i);
            
            if (isActive) {
                // If the vault manages it and limits are hit, automate
                if (vault.checkAutomation(i)) {
                    vault.triggerAutomation(i);
                } else {
                    // Check standard market liquidation
                    MockOracle oracle = market.oracle();
                    uint256 currentDebtUsdt = (borrowAmount * oracle.getPrice(token)) / oracle.getPrice(address(market.usdt()));
                    uint256 totalAssetsUsdt = held + (locked * oracle.getPrice(address(market.usdc()))) / oracle.getPrice(address(market.usdt()));
                    
                    if (currentDebtUsdt >= totalAssetsUsdt) {
                        market.liquidatePosition(i);
                    }
                }
            }
        }
    }
}
