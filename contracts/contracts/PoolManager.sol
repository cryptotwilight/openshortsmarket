// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

contract PoolManager is Ownable {
    mapping(address => bool) public approvedTokens;
    mapping(address => uint256) public totalDeposits;
    mapping(address => uint256) public totalBorrowed;
    mapping(address => mapping(address => uint256)) public userDeposits;
    
    address public shortMarket;

    event TokenApproved(address indexed token, bool status);
    event Deposit(address indexed investor, address indexed token, uint256 amount);
    event Withdraw(address indexed investor, address indexed token, uint256 amount);

    constructor() Ownable(msg.sender) {}

    function setShortMarket(address _shortMarket) external onlyOwner {
        shortMarket = _shortMarket;
    }

    function approveToken(address token, bool status) external onlyOwner {
        approvedTokens[token] = status;
        emit TokenApproved(token, status);
    }

    function deposit(address token, uint256 amount) external {
        require(approvedTokens[token], "Token not approved");
        IERC20(token).transferFrom(msg.sender, address(this), amount);
        totalDeposits[token] += amount;
        userDeposits[token][msg.sender] += amount;
        emit Deposit(msg.sender, token, amount);
    }

    function withdraw(address token, uint256 amount) external {
        require(userDeposits[token][msg.sender] >= amount, "Insufficient balance");
        uint256 available = totalDeposits[token] - totalBorrowed[token];
        require(available >= amount, "Insufficient pool liquidity");
        
        userDeposits[token][msg.sender] -= amount;
        totalDeposits[token] -= amount;
        IERC20(token).transfer(msg.sender, amount);
        emit Withdraw(msg.sender, token, amount);
    }

    modifier onlyMarket() {
        require(msg.sender == shortMarket, "Only market");
        _;
    }

    function borrow(address token, uint256 amount) external onlyMarket {
        require(totalDeposits[token] - totalBorrowed[token] >= amount, "Insufficient pool liquidity");
        totalBorrowed[token] += amount;
        IERC20(token).transfer(shortMarket, amount);
    }

    function repay(address token, uint256 amount) external onlyMarket {
        IERC20(token).transferFrom(shortMarket, address(this), amount);
        totalBorrowed[token] -= amount;
    }
}
