'use client';

import { useState } from 'react';
import toast from 'react-hot-toast';
import { useRouter } from 'next/navigation';
import { MessageSquare } from 'lucide-react';

interface CommentFormProps {
  issueId: string;
  isLoggedIn: boolean;
}

export function CommentForm({ issueId, isLoggedIn }: CommentFormProps) {
  const [content, setContent] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;

    setSubmitting(true);
    try {
      const res = await fetch('/api/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ issueId, content: content.trim() }),
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Failed to submit comment');
      }

      toast.success('Comment added!');
      setContent('');
      router.refresh(); // Re-fetches the server component content dynamically
    } catch (err: any) {
      toast.error(err.message || 'An error occurred');
    } finally {
      setSubmitting(false);
    }
  };

  if (!isLoggedIn) {
    return (
      <div className="bg-slate-50 rounded-2xl p-5 border border-slate-100 text-center text-sm text-gray-500">
        Please{' '}
        <a href="/login" className="text-brand font-bold hover:underline">
          log in
        </a>{' '}
        to write a comment or update.
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3">
      <textarea
        value={content}
        onChange={(e) => setContent(e.target.value)}
        disabled={submitting}
        placeholder="Post a civic update or leave a comment..."
        rows={3}
        maxLength={1000}
        required
        className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand focus:border-transparent transition resize-none disabled:opacity-60"
      />
      <button
        type="submit"
        disabled={submitting || !content.trim()}
        className="self-end flex items-center gap-1.5 px-4 py-2 bg-brand hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold rounded-xl text-xs transition"
      >
        <MessageSquare className="w-4 h-4" />
        Post Comment
      </button>
    </form>
  );
}
