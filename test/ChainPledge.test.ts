import { expect } from "chai";
import { ethers } from "hardhat";
import { ChainPledge } from "../typechain-types";
import { HardhatEthersSigner } from "@nomicfoundation/hardhat-ethers/signers";
import { time } from "@nomicfoundation/hardhat-network-helpers";

describe("ChainPledge", function () {
  let chainPledge: ChainPledge;
  let owner: HardhatEthersSigner;
  let maker: HardhatEthersSigner;
  let witness: HardhatEthersSigner;

  const ONE_DAY = 24 * 60 * 60;
  const MIN_STAKE = ethers.parseEther("0.001");

  beforeEach(async function () {
    // Get signers
    [owner, maker, witness] = await ethers.getSigners();

    // Deploy contract
    const ChainPledgeFactory = await ethers.getContractFactory("ChainPledge");
    chainPledge = await ChainPledgeFactory.deploy();
    await chainPledge.waitForDeployment();
  });

  describe("Deployment", function () {
    it("Should start with zero pledges", async function () {
      expect(await chainPledge.pledgeCount()).to.equal(0);
    });

    it("Should have correct minimum stake", async function () {
      expect(await chainPledge.MIN_STAKE()).to.equal(MIN_STAKE);
    });
  });

  describe("Creating Pledges", function () {
    it("Should create a pledge with valid parameters", async function () {
        const description = "Learn Solidity in 30 days";
        const durationDays = 30;
        const stake = ethers.parseEther("0.01");

        const tx = await chainPledge.connect(maker).createPledge(
            description,
            durationDays,
            witness.address,
            { value: stake }
        );

        // Check event was emitted with correct indexed params
        await expect(tx)
            .to.emit(chainPledge, "PledgeCreated")
            .withArgs(
            0,
            maker.address,
            witness.address,
            description,
            stake,
            (deadline: bigint) => {
                // Deadline should be approximately 30 days from now
                const expectedMin = BigInt(Math.floor(Date.now() / 1000) + (durationDays * ONE_DAY) - 60);
                const expectedMax = BigInt(Math.floor(Date.now() / 1000) + (durationDays * ONE_DAY) + 60);
                return deadline >= expectedMin && deadline <= expectedMax;
            }
            );

        expect(await chainPledge.pledgeCount()).to.equal(1);

        // Verify pledge data
        const pledge = await chainPledge.getPledge(0);
        expect(pledge.maker).to.equal(maker.address);
        expect(pledge.description).to.equal(description);
        expect(pledge.stake).to.equal(stake);
        expect(pledge.witness).to.equal(witness.address);
        expect(pledge.status).to.equal(0); // Active
    });

    it("Should reject stake below minimum", async function () {
      const tooLow = ethers.parseEther("0.0001");

      await expect(
        chainPledge.connect(maker).createPledge(
          "Test pledge",
          7,
          witness.address,
          { value: tooLow }
        )
      ).to.be.revertedWithCustomError(chainPledge, "InsufficientStake");
    });

    it("Should reject self as witness", async function () {
      await expect(
        chainPledge.connect(maker).createPledge(
          "Test pledge",
          7,
          maker.address, // Self as witness
          { value: MIN_STAKE }
        )
      ).to.be.revertedWithCustomError(chainPledge, "CannotWitnessSelf");
    });

    it("Should track pledges by user", async function () {
      await chainPledge.connect(maker).createPledge(
        "First pledge",
        7,
        witness.address,
        { value: MIN_STAKE }
      );

      await chainPledge.connect(maker).createPledge(
        "Second pledge",
        14,
        witness.address,
        { value: MIN_STAKE }
      );

      const userPledges = await chainPledge.getUserPledges(maker.address);
      expect(userPledges.length).to.equal(2);
      expect(userPledges[0]).to.equal(0);
      expect(userPledges[1]).to.equal(1);
    });
  });

  describe("Completing Pledges", function () {
    beforeEach(async function () {
      // Create a pledge first
      await chainPledge.connect(maker).createPledge(
        "Test pledge",
        7,
        witness.address,
        { value: ethers.parseEther("0.01") }
      );
    });

    it("Should allow witness to confirm completion", async function () {
      await expect(chainPledge.connect(witness).confirmComplete(0))
        .to.emit(chainPledge, "PledgeCompleted")
        .withArgs(0, maker.address);

      const pledge = await chainPledge.getPledge(0);
      expect(pledge.status).to.equal(1); // Completed
    });

    it("Should reject non-witness confirmation", async function () {
      await expect(
        chainPledge.connect(maker).confirmComplete(0)
      ).to.be.revertedWithCustomError(chainPledge, "NotPledgeWitness");
    });

    it("Should allow maker to claim refund after completion", async function () {
      // Witness confirms
      await chainPledge.connect(witness).confirmComplete(0);

      // Get maker's balance before
      const balanceBefore = await ethers.provider.getBalance(maker.address);

      // Claim refund
      const tx = await chainPledge.connect(maker).claimRefund(0);
      const receipt = await tx.wait();
      const gasUsed = receipt!.gasUsed * receipt!.gasPrice;

      // Get maker's balance after
      const balanceAfter = await ethers.provider.getBalance(maker.address);

      // Should have received 0.01 ETH back (minus gas)
      const expectedBalance = balanceBefore + ethers.parseEther("0.01") - gasUsed;
      expect(balanceAfter).to.equal(expectedBalance);
    });
  });

  describe("Failed Pledges", function () {
    beforeEach(async function () {
      await chainPledge.connect(maker).createPledge(
        "Test pledge",
        7,
        witness.address,
        { value: ethers.parseEther("0.01") }
      );
    });

    it("Should allow maker to admit failure", async function () {
      const witnessBalanceBefore = await ethers.provider.getBalance(witness.address);

      await expect(chainPledge.connect(maker).admitFailure(0))
        .to.emit(chainPledge, "PledgeFailed")
        .withArgs(0, maker.address);

      const witnessBalanceAfter = await ethers.provider.getBalance(witness.address);

      // Witness should receive the stake
      expect(witnessBalanceAfter - witnessBalanceBefore).to.equal(
        ethers.parseEther("0.01")
      );
    });

    it("Should allow witness to claim forfeit after deadline", async function () {
      // Fast forward past deadline
      await time.increase(8 * ONE_DAY);

      const witnessBalanceBefore = await ethers.provider.getBalance(witness.address);

      const tx = await chainPledge.connect(witness).claimForfeit(0);
      const receipt = await tx.wait();
      const gasUsed = receipt!.gasUsed * receipt!.gasPrice;

      const witnessBalanceAfter = await ethers.provider.getBalance(witness.address);

      // Witness should receive stake minus gas
      expect(witnessBalanceAfter).to.equal(
        witnessBalanceBefore + ethers.parseEther("0.01") - gasUsed
      );
    });

    it("Should reject forfeit claim before deadline", async function () {
      await expect(
        chainPledge.connect(witness).claimForfeit(0)
      ).to.be.revertedWithCustomError(chainPledge, "DeadlineNotPassed");
    });
  });

  describe("View Functions", function () {
    it("Should return correct time remaining", async function () {
      await chainPledge.connect(maker).createPledge(
        "Test pledge",
        7,
        witness.address,
        { value: MIN_STAKE }
      );

      const remaining = await chainPledge.timeRemaining(0);
      
      // Should be approximately 7 days in seconds
      expect(remaining).to.be.closeTo(BigInt(7 * ONE_DAY), BigInt(10));
    });

    it("Should return zero time remaining after deadline", async function () {
      await chainPledge.connect(maker).createPledge(
        "Test pledge",
        1,
        witness.address,
        { value: MIN_STAKE }
      );

      await time.increase(2 * ONE_DAY);

      const remaining = await chainPledge.timeRemaining(0);
      expect(remaining).to.equal(0);
    });

    it("Should correctly report expired status", async function () {
      await chainPledge.connect(maker).createPledge(
        "Test pledge",
        1,
        witness.address,
        { value: MIN_STAKE }
      );

      expect(await chainPledge.isExpired(0)).to.be.false;

      await time.increase(2 * ONE_DAY);

      expect(await chainPledge.isExpired(0)).to.be.true;
    });
  });
});