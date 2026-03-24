// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

interface IOracle {
    function getPrice(address token) external view returns (uint256);
}

contract MockOracle is IOracle {
    mapping(address => uint256) public prices;
    
    // The Somnia Reactivity handler will listen to this event
    event PriceUpdated(address indexed token, uint256 newPrice);

    function updatePrice(address token, uint256 newPrice) external {
        prices[token] = newPrice;
        emit PriceUpdated(token, newPrice);
    }
    
    function getPrice(address token) external view override returns (uint256) {
        return prices[token];
    }
}
