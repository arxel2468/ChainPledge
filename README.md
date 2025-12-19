
# ChainPledge 📜

A decentralized promise-keeping dApp where users make public commitments with ETH at stake. Keep your promise and reclaim your stake. Break it, and your witness claims your forfeit.

![ChainPledge](https://img.shields.io/badge/Solidity-0.8.20-blue)
![Network](https://img.shields.io/badge/Network-Sepolia-purple)
![License](https://img.shields.io/badge/License-MIT-green)

## 🎯 Concept

Traditional promises are easily broken. ChainPledge adds skin in the game:

1. **Make a Pledge** - Stake ETH and set a deadline
2. **Assign a Witness** - Someone who will verify completion
3. **Complete or Fail** - Witness confirms success, or stake is forfeited

```
┌─────────────────────────────────────────────────────────────┐
│                                                             │
│  "I pledge to complete 30 days of LeetCode"                │
│                                                             │
│  Stake: 0.05 ETH         Deadline: 30 days                 │
│  Witness: 0x7a3...f92    Status: ⏳ Active                 │
│                                                             │
│  [✅ Confirm Complete]  [❌ Admit Failure]                  │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

## 🏗️ Architecture

```
┌──────────────────┐     ┌──────────────────┐
│   Next.js App    │────▶│  Smart Contract  │
│   (Frontend)     │     │   (Solidity)     │
└────────┬─────────┘     └────────┬─────────┘
         │                        │
         ▼                        ▼
┌──────────────────┐     ┌──────────────────┐
│     wagmi        │     │  Sepolia Chain   │
│   ConnectKit     │     │   (Testnet)      │
└──────────────────┘     └──────────────────┘
```

## 🚀 Live Demo

- **Contract**: [0x5cA00f356CcdEDfF938D15c30eD4999880fbD238](https://sepolia.etherscan.io/address/0x5cA00f356CcdEDfF938D15c30eD4999880fbD238)
- **Network**: Sepolia Testnet

## ✨ Features

### Smart Contract
- ✅ Create pledges with ETH stake (min 0.001 ETH)
- ✅ Assign witness for verification
- ✅ Time-locked commitments (min 1 day)
- ✅ Witness confirms completion → maker claims refund
- ✅ Maker admits failure → witness receives stake
- ✅ Deadline expires → witness can claim forfeit

### Frontend
- ✅ Wallet connection (MetaMask, WalletConnect, etc.)
- ✅ Create pledge with custom stake and duration
- ✅ View all pledges on the blockchain
- ✅ My Pledges page (as maker & witness)
- ✅ Role-based action buttons
- ✅ Real-time status updates
- ✅ Paper/parchment visual theme

## 🛠️ Tech Stack

| Layer | Technology |
|-------|------------|
| Smart Contract | Solidity 0.8.20 |
| Development | Hardhat |
| Frontend | Next.js 14, TypeScript |
| Web3 | wagmi, viem, ConnectKit |
| Styling | Tailwind CSS |
| Network | Sepolia Testnet |
| RPC | Alchemy / Public RPC |

## 📦 Installation

### Prerequisites
- Node.js 18+
- MetaMask wallet
- Sepolia test ETH ([Get from faucet](https://sepoliafaucet.com))

### Clone & Install

```bash
git clone https://github.com/arxel2468/chainpledge.git
cd chainpledge

# Install contract dependencies
npm install

# Install frontend dependencies
cd frontend
npm install
```

### Environment Setup

Create `.env` in root:
```env
ALCHEMY_SEPOLIA_URL=https://eth-sepolia.g.alchemy.com/v2/YOUR_API_KEY
PRIVATE_KEY=your_wallet_private_key
```

Create `frontend/.env.local`:
```env
NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID=your_project_id
```

### Run Locally

```bash
# Terminal 1: Run frontend
cd frontend
npm run dev

# Open http://localhost:3000
```

### Deploy Contract (Optional)

```bash
# Compile
npx hardhat compile

# Test
npx hardhat test

# Deploy to Sepolia
npx hardhat run scripts/deploy.ts --network sepolia
```

## 📜 Smart Contract API

### Write Functions

| Function | Description |
|----------|-------------|
| `createPledge(description, durationDays, witness)` | Create new pledge with ETH stake |
| `confirmComplete(pledgeId)` | Witness confirms completion |
| `claimRefund(pledgeId)` | Maker claims stake after completion |
| `admitFailure(pledgeId)` | Maker forfeits stake to witness |
| `claimForfeit(pledgeId)` | Witness claims after deadline passed |

### Read Functions

| Function | Description |
|----------|-------------|
| `getPledge(pledgeId)` | Get pledge details |
| `getUserPledges(address)` | Get all pledges by maker |
| `getWitnessPledges(address)` | Get all pledges by witness |
| `timeRemaining(pledgeId)` | Seconds until deadline |
| `isExpired(pledgeId)` | Check if deadline passed |

### Events

```solidity
event PledgeCreated(uint256 id, address maker, address witness, string description, uint256 stake, uint256 deadline);
event PledgeCompleted(uint256 id, address maker);
event PledgeFailed(uint256 id, address maker);
event StakeRefunded(uint256 id, address maker, uint256 amount);
event StakeForfeited(uint256 id, address witness, uint256 amount);
```

## 🎨 Design

Paper/parchment theme inspired by legal contracts:
- **Background**: Cream (#FDF6E3)
- **Text**: Dark brown (#5C4033)
- **Accent**: Gold (#DAA520)
- **Seal**: Wax red (#8B0000)

## 🧪 Testing

```bash
npx hardhat test

# Output:
  ChainPledge
    ✔ Should create a pledge with valid parameters
    ✔ Should allow witness to confirm completion
    ✔ Should allow maker to claim refund
    ✔ Should allow maker to admit failure
    ✔ Should allow witness to claim forfeit after deadline
    ... (15 tests passing)
```

## 🔒 Security Considerations

- Minimum stake prevents spam (0.001 ETH)
- Cannot witness your own pledge
- Only witness can confirm completion
- Only maker can admit failure
- Forfeit only claimable after deadline
- Re-entrancy safe (state changes before transfers)

## 📈 Future Improvements

- [ ] NFT badge for successful pledges
- [ ] Partial stake forfeit (percentage to witness)
- [ ] Multi-witness support
- [ ] Dispute resolution mechanism
- [ ] Mainnet deployment

## 👤 Author

**Amit Pandit**
- GitHub: [@arxel2468](https://github.com/arxel2468)

## 📄 License

MIT License - see [LICENSE](LICENSE) file

---

**Made with 📜 and Solidity**
```
