// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "./ShortMarket.sol";
import "./MockOracle.sol";

contract AutomationVault {
    ShortMarket public market;
    MockOracle public oracle;

    struct AutoRule {
        address user;
        uint256 tpPrice;
        uint256 slPrice;
    }

    mapping(uint256 => AutoRule) public rules;

    constructor(address _market, address _oracle) {
        market = ShortMarket(_market);
        oracle = MockOracle(_oracle);
    }

    function openShortWithRules(
        address token,
        uint256 borrowAmount,
        uint256 lockUsdcAmount,
        uint256 tpPrice,
        uint256 slPrice
    ) external {
        market.usdc().transferFrom(msg.sender, address(this), lockUsdcAmount);
        market.usdc().approve(address(market), lockUsdcAmount);
        market.depositCollateral(lockUsdcAmount);

        uint256 posId = market.nextPositionId();
        market.openShort(token, borrowAmount, lockUsdcAmount);

        rules[posId] = AutoRule(msg.sender, tpPrice, slPrice);
    }

    function checkAutomation(uint256 posId) public view returns (bool) {
        AutoRule memory rule = rules[posId];
        if (rule.user == address(0)) return false;
        
        (, address token, , , , bool isActive) = market.positions(posId);
        if (!isActive) return false;

        uint256 currentPrice = oracle.getPrice(token);
        bool tpTriggered = currentPrice <= rule.tpPrice;
        bool slTriggered = currentPrice >= rule.slPrice;

        return tpTriggered || slTriggered;
    }

    function triggerAutomation(uint256 posId) external {
        require(checkAutomation(posId), "Rules not met");

        market.closeShort(posId);

        // Vault now has the returned USDC & USDT if profitable.
        // It must send to the original user.
        AutoRule memory rule = rules[posId];
        uint256 usdtBal = market.usdt().balanceOf(address(this));
        if (usdtBal > 0) {
            market.usdt().transfer(rule.user, usdtBal);
        }
        
        uint256 usdcCap = market.getAvailableCapacity(address(this));
        if (usdcCap > 0) {
            market.withdrawCollateral(usdcCap);
            market.usdc().transfer(rule.user, usdcCap);
        }
    }
}
