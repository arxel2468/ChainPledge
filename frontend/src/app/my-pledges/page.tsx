'use client';

import { useAccount, useReadContract } from 'wagmi';
import { formatEther } from 'viem';
import { CHAINPLEDGE_ADDRESS, CHAINPLEDGE_ABI } from '@/lib/contract';
import { ConnectKitButton } from 'connectkit';
import Link from 'next/link';
import { PledgeActions } from '@/components/PledgeActions';

const PledgeStatus = ['Active', 'Completed', 'Failed', 'Claimed'] as const;

export default function MyPledgesPage() {
  const { address } = useAccount();

  // Get pledges where user is maker
  const { data: makerPledgeIds, refetch: refetchMaker } = useReadContract({
    address: CHAINPLEDGE_ADDRESS,
    abi: CHAINPLEDGE_ABI,
    functionName: 'getUserPledges',
    args: address ? [address] : undefined,
  });

  // Get pledges where user is witness
  const { data: witnessPledgeIds, refetch: refetchWitness } = useReadContract({
    address: CHAINPLEDGE_ADDRESS,
    abi: CHAINPLEDGE_ABI,
    functionName: 'getWitnessPledges',
    args: address ? [address] : undefined,
  });

  const handleRefresh = () => {
    refetchMaker();
    refetchWitness();
  };

  if (!address) {
    return (
      <div className="min-h-screen flex flex-col">
        <Header />
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <p className="text-xl text-[#8B7355] mb-4">Connect your wallet to view your pledges</p>
            <ConnectKitButton />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <Header />

      <main className="max-w-4xl mx-auto px-4 py-12">
        <h2 className="text-3xl font-bold mb-8 text-center">My Pledges</h2>

        {/* Pledges I Made */}
        <section className="mb-12">
          <h3 className="text-xl font-bold mb-4 flex items-center">
            <span className="w-8 h-8 bg-[#5C4033] text-[#FDF6E3] rounded-full flex items-center justify-center text-sm mr-2">
              👤
            </span>
            Pledges I Made
          </h3>

          {makerPledgeIds && makerPledgeIds.length > 0 ? (
            <div className="space-y-4">
              {[...makerPledgeIds].reverse().map((id) => (
                <PledgeDetailCard
                  key={id.toString()}
                  pledgeId={Number(id)}
                  role="maker"
                  onRefresh={handleRefresh}
                />
              ))}
            </div>
          ) : (
            <div className="pledge-border rounded-lg p-6 bg-[#F5E6D3]/30 text-center text-[#8B7355]">
              You haven't made any pledges yet.
            </div>
          )}
        </section>

        {/* Pledges I Witness */}
        <section>
          <h3 className="text-xl font-bold mb-4 flex items-center">
            <span className="w-8 h-8 bg-[#DAA520] text-white rounded-full flex items-center justify-center text-sm mr-2">
              👁️
            </span>
            Pledges I Witness
          </h3>

          {witnessPledgeIds && witnessPledgeIds.length > 0 ? (
            <div className="space-y-4">
              {[...witnessPledgeIds].reverse().map((id) => (
                <PledgeDetailCard
                  key={id.toString()}
                  pledgeId={Number(id)}
                  role="witness"
                  onRefresh={handleRefresh}
                />
              ))}
            </div>
          ) : (
            <div className="pledge-border rounded-lg p-6 bg-[#F5E6D3]/30 text-center text-[#8B7355]">
              You're not witnessing any pledges.
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

// Header Component
function Header() {
  return (
    <header className="border-b-2 border-[#5C4033]">
      <div className="max-w-6xl mx-auto px-4 py-4 flex justify-between items-center">
        <Link href="/" className="flex items-center space-x-3">
          <div className="w-10 h-10 wax-seal rounded-full flex items-center justify-center">
            <span className="text-white text-lg">📜</span>
          </div>
          <h1 className="text-2xl font-bold tracking-wide">ChainPledge</h1>
        </Link>
        <div className="flex items-center space-x-4">
          <Link href="/" className="text-[#8B7355] hover:text-[#5C4033]">
            Home
          </Link>
          <Link href="/my-pledges" className="text-[#5C4033] font-semibold">
            My Pledges
          </Link>
          <ConnectKitButton />
        </div>
      </div>
    </header>
  );
}

// Pledge Detail Card
function PledgeDetailCard({
  pledgeId,
  role,
  onRefresh
}: {
  pledgeId: number;
  role: 'maker' | 'witness';
  onRefresh: () => void;
}) {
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

  const handleSuccess = () => {
    refetch();
    refetchTime();
    onRefresh();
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
    0: 'bg-yellow-100 text-yellow-800 border-yellow-300',
    1: 'bg-green-100 text-green-800 border-green-300',
    2: 'bg-red-100 text-red-800 border-red-300',
    3: 'bg-gray-100 text-gray-800 border-gray-300',
  };

  const formatTimeRemaining = (seconds: bigint) => {
    const s = Number(seconds);
    if (s <= 0) return '⏰ Expired';
    const days = Math.floor(s / 86400);
    const hours = Math.floor((s % 86400) / 3600);
    if (days > 0) return `${days}d ${hours}h remaining`;
    const mins = Math.floor((s % 3600) / 60);
    return `${hours}h ${mins}m remaining`;
  };

  const formatDate = (timestamp: bigint) => {
    return new Date(Number(timestamp) * 1000).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  return (
    <div className={`pledge-border rounded-lg p-6 bg-[#F5E6D3]/30 ${
      role === 'witness' ? 'border-l-4 border-l-[#DAA520]' : 'border-l-4 border-l-[#5C4033]'
    }`}>
      {/* Status Banner */}
      <div className="flex justify-between items-start mb-4">
        <div>
          <span className="text-xs font-mono text-[#8B7355]">
            Pledge #{pledgeId}
          </span>
          <span className={`ml-2 text-xs px-2 py-0.5 rounded-full border ${statusColors[pledge.status as keyof typeof statusColors]}`}>
            {PledgeStatus[pledge.status]}
          </span>
        </div>
        <div className="text-right text-xs text-[#8B7355]">
          Created {formatDate(pledge.createdAt)}
        </div>
      </div>

      {/* Description */}
      <p className="text-xl font-semibold mb-4">"{pledge.description}"</p>

      {/* Details Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
        <div>
          <p className="text-xs text-[#8B7355]">Stake</p>
          <p className="font-semibold">◆ {formatEther(pledge.stake)} ETH</p>
        </div>
        <div>
          <p className="text-xs text-[#8B7355]">Time</p>
          <p className="font-semibold">
            {timeRemaining !== undefined ? formatTimeRemaining(timeRemaining) : '...'}
          </p>
        </div>
        <div>
          <p className="text-xs text-[#8B7355]">Maker</p>
          <p className="font-mono text-sm">
            {pledge.maker.slice(0, 6)}...{pledge.maker.slice(-4)}
          </p>
        </div>
        <div>
          <p className="text-xs text-[#8B7355]">Witness</p>
          <p className="font-mono text-sm">
            {pledge.witness.slice(0, 6)}...{pledge.witness.slice(-4)}
          </p>
        </div>
      </div>

      {/* Actions */}
      <PledgeActions
        pledgeId={pledgeId}
        maker={pledge.maker}
        witness={pledge.witness}
        status={pledge.status}
        isExpired={isExpired || false}
        onSuccess={handleSuccess}
      />
    </div>
  );
}
