'use client';

import { ConnectKitButton } from 'connectkit';
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from 'wagmi';
import { parseEther, formatEther } from 'viem';
import { useState, useEffect } from 'react';
import { CHAINPLEDGE_ADDRESS, CHAINPLEDGE_ABI } from '@/lib/contract';
import { PledgeActions } from '@/components/PledgeActions';
import Link from 'next/link';

// Pledge status enum matching contract
const PledgeStatus = ['Active', 'Completed', 'Failed', 'Claimed'] as const;

interface Pledge {
  id: bigint;
  maker: string;
  description: string;
  stake: bigint;
  deadline: bigint;
  witness: string;
  status: number;
  createdAt: bigint;
}

export default function Home() {
  const { address, isConnected } = useAccount();
  const [showCreateForm, setShowCreateForm] = useState(false);

  // Form state
  const [description, setDescription] = useState('');
  const [durationDays, setDurationDays] = useState('7');
  const [witnessAddress, setWitnessAddress] = useState('');
  const [stakeAmount, setStakeAmount] = useState('0.01');

  // Read total pledge count
  const { data: pledgeCount, refetch: refetchCount } = useReadContract({
    address: CHAINPLEDGE_ADDRESS,
    abi: CHAINPLEDGE_ABI,
    functionName: 'pledgeCount',
  });

  // Write contract
  const { writeContract, data: hash, isPending, error } = useWriteContract();

  // Wait for transaction
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({
    hash,
  });

  // Refetch on success
  useEffect(() => {
    if (isSuccess) {
      refetchCount();
      setShowCreateForm(false);
      setDescription('');
      setDurationDays('7');
      setWitnessAddress('');
      setStakeAmount('0.01');
    }
  }, [isSuccess, refetchCount]);

  const handleCreatePledge = () => {
    if (!description || !witnessAddress || !durationDays || !stakeAmount) {
      alert('Please fill all fields');
      return;
    }

    writeContract({
      address: CHAINPLEDGE_ADDRESS,
      abi: CHAINPLEDGE_ABI,
      functionName: 'createPledge',
      args: [description, BigInt(durationDays), witnessAddress as `0x${string}`],
      value: parseEther(stakeAmount),
    });
  };

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="border-b-2 border-[#5C4033]">
        <div className="max-w-6xl mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 wax-seal rounded-full flex items-center justify-center">
              <span className="text-white text-lg">📜</span>
            </div>
            <h1 className="text-2xl font-bold tracking-wide">ChainPledge</h1>
          </div>
          <div className="flex items-center space-x-4">
            <Link href="/" className="text-[#5C4033] font-semibold">
              Home
            </Link>
            <Link href="/my-pledges" className="text-[#8B7355] hover:text-[#5C4033]">
              My Pledges
            </Link>
            <ConnectKitButton />
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="max-w-6xl mx-auto px-4 py-16 text-center">
        <h2 className="text-5xl font-bold mb-4" style={{ fontFamily: 'var(--font-fell)' }}>
          Promises on the Blockchain
        </h2>
        <p className="text-xl text-[#8B7355] mb-8 max-w-2xl mx-auto">
          Make public commitments with ETH at stake. Keep your promise and reclaim your stake. 
          Break it, and your witness claims your forfeit.
        </p>

        {/* Stats */}
        <div className="flex justify-center space-x-12 mb-12">
          <div className="text-center">
            <p className="text-4xl font-bold text-[#DAA520]">
              {pledgeCount?.toString() || '0'}
            </p>
            <p className="text-sm text-[#8B7355]">Pledges Made</p>
          </div>
          <div className="text-center">
            <p className="text-4xl font-bold text-[#DAA520]">◆</p>
            <p className="text-sm text-[#8B7355]">Sepolia Testnet</p>
          </div>
        </div>

        {/* CTA */}
        {address ? (
          <button
            onClick={() => setShowCreateForm(true)}
            className="btn-primary text-lg px-8 py-3"
          >
            ✍️ Make a Pledge
          </button>
        ) : (
          <div className="text-[#8B7355]">
            Connect your wallet to make a pledge
          </div>
        )}
      </section>

      {/* Create Pledge Modal */}
      {showCreateForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-[#FDF6E3] pledge-border rounded-lg max-w-lg w-full p-8">
            {/* Header */}
            <div className="text-center mb-6">
              <div className="w-16 h-16 wax-seal rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl">📜</span>
              </div>
              <h3 className="text-2xl font-bold">Solemn Pledge</h3>
              <p className="text-[#8B7355] text-sm">Your commitment shall be inscribed on the blockchain</p>
            </div>

            {/* Form */}
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-semibold mb-1">I hereby pledge to:</label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Complete 30 days of meditation..."
                  className="input-field h-24 resize-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold mb-1">Duration (days)</label>
                  <input
                    type="number"
                    min="1"
                    value={durationDays}
                    onChange={(e) => setDurationDays(e.target.value)}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold mb-1">Stake (ETH)</label>
                  <input
                    type="number"
                    step="0.001"
                    min="0.001"
                    value={stakeAmount}
                    onChange={(e) => setStakeAmount(e.target.value)}
                    className="input-field"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold mb-1">Witness Address</label>
                <input
                  type="text"
                  value={witnessAddress}
                  onChange={(e) => setWitnessAddress(e.target.value)}
                  placeholder="0x..."
                  className="input-field font-mono text-sm"
                />
                <p className="text-xs text-[#8B7355] mt-1">
                  Your witness will verify completion. They receive your stake if you fail.
                </p>
              </div>

              {/* Error Display */}
              {error && (
                <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-2 rounded text-sm">
                  {error.message.includes('User rejected') 
                    ? 'Transaction cancelled' 
                    : 'Error creating pledge'}
                </div>
              )}

              {/* Success Message */}
              {isSuccess && (
                <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-2 rounded text-sm">
                  ✅ Pledge created successfully!
                </div>
              )}

              {/* Buttons */}
              <div className="flex space-x-3 pt-4">
                <button
                  onClick={() => setShowCreateForm(false)}
                  className="btn-secondary flex-1"
                  disabled={isPending || isConfirming}
                >
                  Cancel
                </button>
                <button
                  onClick={handleCreatePledge}
                  disabled={isPending || isConfirming}
                  className="btn-primary flex-1"
                >
                  {isPending ? '✍️ Signing...' : isConfirming ? '⏳ Confirming...' : '🔏 Seal Pledge'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Recent Pledges Section */}
      <section className="max-w-6xl mx-auto px-4 py-12">
        <h3 className="text-2xl font-bold mb-6 text-center">Recent Pledges</h3>
        
        {pledgeCount && pledgeCount > 0n ? (
          <PledgeList count={Number(pledgeCount)} />
        ) : (
          <div className="text-center text-[#8B7355] py-12 pledge-border rounded-lg bg-[#F5E6D3]/30">
            <p className="text-lg mb-2">No pledges yet</p>
            <p className="text-sm">Be the first to make a commitment!</p>
          </div>
        )}
      </section>

      {/* Footer */}
      <footer className="border-t-2 border-[#5C4033] mt-12">
        <div className="max-w-6xl mx-auto px-4 py-6 text-center text-[#8B7355] text-sm">
          <p>ChainPledge • Deployed on Sepolia Testnet</p>
          <p className="font-mono text-xs mt-1">{CHAINPLEDGE_ADDRESS}</p>
        </div>
      </footer>
    </div>
  );
}

// Pledge List Component
function PledgeList({ count }: { count: number }) {
  // Show last 5 pledges (newest first)
  const pledgeIds = Array.from({ length: Math.min(count, 5) }, (_, i) => count - 1 - i);

  return (
    <div className="space-y-4">
      {pledgeIds.map((id) => (
        <PledgeCard key={id} pledgeId={id} />
      ))}
    </div>
  );
}

// Single Pledge Card
function PledgeCard({ pledgeId }: { pledgeId: number }) {
  const { data: pledge, refetch } = useReadContract({
    address: CHAINPLEDGE_ADDRESS,
    abi: CHAINPLEDGE_ABI,
    functionName: 'getPledge',
    args: [BigInt(pledgeId)],
  });

  const { data: timeRemaining, refetch: refetchTime } = useReadContract({
    address: CHAINPLEDGE_ADDRESS,
    abi: CHAINPLEDGE_ABI,
    functionName: 'timeRemaining',
    args: [BigInt(pledgeId)],
  });

  const { data: isExpired } = useReadContract({
    address: CHAINPLEDGE_ADDRESS,
    abi: CHAINPLEDGE_ABI,
    functionName: 'isExpired',
    args: [BigInt(pledgeId)],
  });

  const handleRefresh = () => {
    refetch();
    refetchTime();
  };

  if (!pledge) {
    return (
      <div className="pledge-border rounded-lg p-6 bg-[#F5E6D3]/30 animate-pulse">
        <div className="h-4 bg-[#8B7355]/20 rounded w-3/4 mb-2"></div>
        <div className="h-3 bg-[#8B7355]/20 rounded w-1/2"></div>
      </div>
    );
  }

  const statusColors = {
    0: 'bg-yellow-100 text-yellow-800', // Active
    1: 'bg-green-100 text-green-800',   // Completed
    2: 'bg-red-100 text-red-800',       // Failed
    3: 'bg-gray-100 text-gray-800',     // Claimed
  };

  const formatTimeRemaining = (seconds: bigint) => {
    const s = Number(seconds);
    if (s <= 0) return 'Expired';
    const days = Math.floor(s / 86400);
    const hours = Math.floor((s % 86400) / 3600);
    if (days > 0) return `${days}d ${hours}h remaining`;
    const mins = Math.floor((s % 3600) / 60);
    return `${hours}h ${mins}m remaining`;
  };

  return (
    <div className="pledge-border rounded-lg p-6 bg-[#F5E6D3]/30">
      <div className="flex justify-between items-start">
        <div className="flex-1">
          <div className="flex items-center space-x-2 mb-2">
            <span className="text-xs font-mono text-[#8B7355]">
              Pledge #{pledgeId}
            </span>
            <span className={`text-xs px-2 py-0.5 rounded-full ${statusColors[pledge.status as keyof typeof statusColors]}`}>
              {PledgeStatus[pledge.status]}
            </span>
          </div>
          <p className="text-lg font-semibold mb-2">"{pledge.description}"</p>
          <div className="flex items-center space-x-4 text-sm text-[#8B7355]">
            <span>◆ {formatEther(pledge.stake)} ETH</span>
            <span>•</span>
            <span>{timeRemaining !== undefined ? formatTimeRemaining(timeRemaining) : '...'}</span>
          </div>
        </div>
        <div className="text-right text-xs text-[#8B7355]">
          <p>Maker: {pledge.maker.slice(0, 6)}...{pledge.maker.slice(-4)}</p>
          <p>Witness: {pledge.witness.slice(0, 6)}...{pledge.witness.slice(-4)}</p>
        </div>
      </div>

      {/* Actions */}
      <PledgeActions
        pledgeId={pledgeId}
        maker={pledge.maker}
        witness={pledge.witness}
        status={pledge.status}
        isExpired={isExpired || false}
        onSuccess={handleRefresh}
      />
    </div>
  );
}
