'use client';

import { useState, useEffect } from 'react';
import { Heart } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import toast from 'react-hot-toast';

interface UpvoteButtonProps {
  issueId: string;
  initialUpvotes: number;
}

export function UpvoteButton({ issueId, initialUpvotes }: UpvoteButtonProps) {
  const [upvotes, setUpvotes] = useState(initialUpvotes);
  const [hasVoted, setHasVoted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);

  useEffect(() => {
    const checkVoteStatus = async () => {
      try {
        const supabase = createClient();
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) {
          setLoading(false);
          return;
        }
        setUserId(user.id);

        const { data, error } = await supabase
          .from('issue_votes')
          .select('id')
          .eq('issue_id', issueId)
          .eq('user_id', user.id)
          .maybeSingle();

        if (data && !error) {
          setHasVoted(true);
        }
      } catch (err) {
        console.warn('Failed to fetch user vote status:', err);
      } finally {
        setLoading(false);
      }
    };

    checkVoteStatus();
  }, [issueId]);

  const handleUpvote = async () => {
    if (!userId) {
      toast.error('Please log in to upvote');
      return;
    }

    // Optimistic Update
    const prevHasVoted = hasVoted;
    const prevUpvotes = upvotes;

    setHasVoted(!prevHasVoted);
    setUpvotes(prevHasVoted ? Math.max(0, prevUpvotes - 1) : prevUpvotes + 1);

    try {
      const res = await fetch('/api/upvote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ issue_id: issueId }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to toggle upvote');
      }

      setUpvotes(data.upvotes);
      setHasVoted(data.action === 'added');
    } catch (err: any) {
      // Revert optimistic update
      setHasVoted(prevHasVoted);
      setUpvotes(prevUpvotes);
      toast.error(err.message || 'Failed to upvote');
    }
  };

  return (
    <button
      onClick={handleUpvote}
      disabled={loading}
      className={`inline-flex items-center gap-2 px-4 rounded-xl border font-bold text-sm transition-all duration-150 min-h-[44px] ${
        hasVoted
          ? 'bg-red-50 text-red-600 border-red-200 hover:bg-red-100'
          : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
      }`}
    >
      <Heart className={`w-5 h-5 ${hasVoted ? 'fill-red-600 text-red-600' : ''}`} />
      <span>{upvotes} {upvotes === 1 ? 'Upvote' : 'Upvotes'}</span>
    </button>
  );
}
