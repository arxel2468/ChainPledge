import { ethers } from "hardhat";

async function main() {
  console.log("🚀 Deploying ChainPledge...\n");

  // Get deployer
  const [deployer] = await ethers.getSigners();
  console.log("📍 Deployer address:", deployer.address);

  // Check balance
  const balance = await ethers.provider.getBalance(deployer.address);
  console.log("💰 Deployer balance:", ethers.formatEther(balance), "ETH\n");

  // Deploy
  const ChainPledge = await ethers.getContractFactory("ChainPledge");
  const chainPledge = await ChainPledge.deploy();

  await chainPledge.waitForDeployment();

  const address = await chainPledge.getAddress();

  console.log("═══════════════════════════════════════════════");
  console.log("  ✅ ChainPledge deployed successfully!");
  console.log("═══════════════════════════════════════════════");
  console.log("");
  console.log("  📍 Contract address:", address);
  console.log("");
  console.log("  🔍 View on Etherscan:");
  console.log(`     https://sepolia.etherscan.io/address/${address}`);
  console.log("");
  console.log("═══════════════════════════════════════════════");

  // Save deployment info
  console.log("\n📝 Save this address for the frontend!");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});