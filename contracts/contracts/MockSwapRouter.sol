// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "./MockOracle.sol";
import "./MockERC20.sol"; // We will create this

interface ISwapRouter {
    function exactInputSingle(
        address tokenIn,
        address tokenOut,
        uint256 amountIn
    ) external returns (uint256 amountOut);
    
    function exactOutputSingle(
        address tokenIn,
        address tokenOut,
        uint256 amountOut
    ) external returns (uint256 amountIn);
}

contract MockSwapRouter is ISwapRouter {
    MockOracle public oracle;

    constructor(address _oracle) {
        oracle = MockOracle(_oracle);
    }

    function exactInputSingle(
        address tokenIn,
        address tokenOut,
        uint256 amountIn
    ) external override returns (uint256 amountOut) {
        // Get prices
        uint256 priceIn = oracle.getPrice(tokenIn);
        uint256 priceOut = oracle.getPrice(tokenOut);
        require(priceIn > 0 && priceOut > 0, "Invalid prices");

        amountOut = (amountIn * priceIn) / priceOut;

        // Burn tokenIn from sender (mock token needs burn function, or we just transfer to address(0))
        IERC20(tokenIn).transferFrom(msg.sender, address(0xdead), amountIn);
        
        // Mint tokenOut to sender
        MockERC20(tokenOut).mint(msg.sender, amountOut);
    }

    function exactOutputSingle(
        address tokenIn,
        address tokenOut,
        uint256 amountOut
    ) external override returns (uint256 amountIn) {
        uint256 priceIn = oracle.getPrice(tokenIn);
        uint256 priceOut = oracle.getPrice(tokenOut);
        require(priceIn > 0 && priceOut > 0, "Invalid prices");

        amountIn = (amountOut * priceOut) / priceIn;

        IERC20(tokenIn).transferFrom(msg.sender, address(0xdead), amountIn);
        MockERC20(tokenOut).mint(msg.sender, amountOut);
    }
}
