'use client';

import { useAccount, useWriteContract, useWaitForTransactionReceipt } from 'wagmi';
import { CHAINPLEDGE_ADDRESS, CHAINPLEDGE_ABI } from '@/lib/contract';
import { useEffect } from 'react';

interface PledgeActionsProps {
  pledgeId: number;
  maker: string;
  witness: string;
  status: number;
  isExpired: boolean;
  onSuccess: () => void;
}

export function PledgeActions({ 
  pledgeId, 
  maker, 
  witness, 
  status, 
  isExpired,
  onSuccess 
}: PledgeActionsProps) {
  const { address } = useAccount();
  
  const { writeContract, data: hash, isPending, error, reset } = useWriteContract();
  
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({
    hash,
  });

  useEffect(() => {
    if (isSuccess) {
      onSuccess();
      reset();
    }
  }, [isSuccess, onSuccess, reset]);

  // Determine what actions are available
  const isMaker = address?.toLowerCase() === maker.toLowerCase();
  const isWitness = address?.toLowerCase() === witness.toLowerCase();
  const isActive = status === 0;
  const isCompleted = status === 1;

  // No actions if not connected or pledge not active/completed
  if (!address) return null;
  if (status === 2 || status === 3) return null; // Failed or Claimed

  const handleConfirmComplete = () => {
    writeContract({
      address: CHAINPLEDGE_ADDRESS,
      abi: CHAINPLEDGE_ABI,
      functionName: 'confirmComplete',
      args: [BigInt(pledgeId)],
    });
  };

  const handleClaimRefund = () => {
    writeContract({
      address: CHAINPLEDGE_ADDRESS,
      abi: CHAINPLEDGE_ABI,
      functionName: 'claimRefund',
      args: [BigInt(pledgeId)],
    });
  };

  const handleAdmitFailure = () => {
    if (!confirm('Are you sure? Your stake will go to the witness.')) return;
    writeContract({
      address: CHAINPLEDGE_ADDRESS,
      abi: CHAINPLEDGE_ABI,
      functionName: 'admitFailure',
      args: [BigInt(pledgeId)],
    });
  };

  const handleClaimForfeit = () => {
    writeContract({
      address: CHAINPLEDGE_ADDRESS,
      abi: CHAINPLEDGE_ABI,
      functionName: 'claimForfeit',
      args: [BigInt(pledgeId)],
    });
  };

  const isLoading = isPending || isConfirming;

  return (
    <div className="mt-4 pt-4 border-t border-[#8B7355]/30">
      {/* Error Display */}
      {error && (
        <div className="text-red-600 text-sm mb-3">
          {error.message.includes('User rejected') 
            ? 'Transaction cancelled' 
            : error.message.includes('NotPledgeWitness')
            ? 'Only the witness can confirm completion'
            : error.message.includes('NotPledgeMaker')
            ? 'Only the pledge maker can do this'
            : error.message.includes('DeadlineNotPassed')
            ? 'Deadline has not passed yet'
            : 'Transaction failed'}
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {/* Witness can confirm completion */}
        {isWitness && isActive && (
          <button
            onClick={handleConfirmComplete}
            disabled={isLoading}
            className="px-4 py-2 bg-green-700 text-white rounded hover:bg-green-800 disabled:opacity-50 text-sm"
          >
            {isLoading ? '⏳ Processing...' : '✅ Confirm Completed'}
          </button>
        )}

        {/* Maker can claim refund after completion */}
        {isMaker && isCompleted && (
          <button
            onClick={handleClaimRefund}
            disabled={isLoading}
            className="px-4 py-2 bg-[#DAA520] text-white rounded hover:bg-[#B8860B] disabled:opacity-50 text-sm"
          >
            {isLoading ? '⏳ Processing...' : '💰 Claim Refund'}
          </button>
        )}

        {/* Maker can admit failure */}
        {isMaker && isActive && (
          <button
            onClick={handleAdmitFailure}
            disabled={isLoading}
            className="px-4 py-2 bg-red-700 text-white rounded hover:bg-red-800 disabled:opacity-50 text-sm"
          >
            {isLoading ? '⏳ Processing...' : '❌ Admit Failure'}
          </button>
        )}

        {/* Witness can claim forfeit after deadline */}
        {isWitness && isActive && isExpired && (
          <button
            onClick={handleClaimForfeit}
            disabled={isLoading}
            className="px-4 py-2 bg-[#8B0000] text-white rounded hover:bg-red-900 disabled:opacity-50 text-sm"
          >
            {isLoading ? '⏳ Processing...' : '🔥 Claim Forfeit'}
          </button>
        )}

        {/* Show role indicator */}
        {(isMaker || isWitness) && (
          <span className="px-3 py-2 bg-[#5C4033]/10 rounded text-sm text-[#5C4033]">
            {isMaker ? '👤 You are the maker' : '👁️ You are the witness'}
          </span>
        )}
      </div>
    </div>
  );
}