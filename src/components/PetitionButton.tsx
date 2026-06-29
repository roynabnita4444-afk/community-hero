'use client';

import { useState } from 'react';
import toast from 'react-hot-toast';
import { PenLine, Loader2, CheckCircle2, Megaphone, Flame } from 'lucide-react';

interface PetitionButtonProps {
  issueId: string;
  initialSignatures: number;
  initialHasSigned: boolean;
  isLoggedIn: boolean;
}

export function PetitionButton({
  issueId,
  initialSignatures,
  initialHasSigned,
  isLoggedIn,
}: PetitionButtonProps) {
  const [signatures, setSignatures] = useState(initialSignatures);
  const [hasSigned, setHasSigned] = useState(initialHasSigned);
  const [loading, setLoading] = useState(false);

  const handleSign = async () => {
    if (!isLoggedIn) {
      toast.error('Please log in to sign the petition');
      return;
    }
    if (hasSigned || loading) return;

    setLoading(true);
    try {
      const res = await fetch('/api/sign', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ issue_id: issueId }),
      });

      const data = await res.json() as { signed?: boolean; signatures?: number; error?: string };

      if (!res.ok) {
        if (res.status === 409) {
          toast('You already signed this petition! ✍️', { icon: '✅' });
          setHasSigned(true);
          return;
        }
        throw new Error(data.error ?? 'Failed to sign');
      }

      setSignatures(data.signatures ?? signatures + 1);
      setHasSigned(true);
      toast.success('Petition signed! Your voice matters 📢');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Something went wrong';
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  // Status label
  const statusLabel =
    signatures >= 50 ? (
      <span className="flex items-center gap-1.5 text-xs font-bold text-red-600">
        <Flame className="w-3.5 h-3.5" aria-hidden="true" />
        🔥 VIRAL — This issue cannot be ignored!
      </span>
    ) : signatures >= 10 ? (
      <span className="flex items-center gap-1.5 text-xs font-bold text-amber-600">
        <Megaphone className="w-3.5 h-3.5" aria-hidden="true" />
        📢 TRENDING — {signatures} citizens demanding action!
      </span>
    ) : (
      <span className="text-xs text-gray-500">
        {signatures} {signatures === 1 ? 'citizen has' : 'citizens have'} signed this petition
      </span>
    );

  return (
    <div className="flex flex-col gap-2.5">
      <button
        onClick={handleSign}
        disabled={hasSigned || loading}
        aria-label={hasSigned ? 'Already signed' : 'Sign petition to demand government action'}
        className={`flex items-center justify-center gap-2 w-full py-3 px-5 rounded-2xl font-bold text-sm transition-all duration-150 border min-h-[44px] ${
          hasSigned
            ? 'bg-emerald-50 text-emerald-700 border-emerald-200 cursor-default'
            : 'bg-red-600 hover:bg-red-700 text-white border-transparent shadow-sm hover:shadow-md'
        }`}
      >
        {loading ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : hasSigned ? (
          <>
            <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
            Petition Signed ✓
          </>
        ) : (
          <>
            <PenLine className="w-4 h-4" aria-hidden="true" />
            ✍️ Sign to Demand Government Action
          </>
        )}
      </button>
      {statusLabel}
    </div>
  );
}
