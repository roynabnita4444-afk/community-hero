'use client';

import toast from 'react-hot-toast';
import { Copy } from 'lucide-react';

interface CopyLinkButtonProps {
  url: string;
}

export function CopyLinkButton({ url }: CopyLinkButtonProps) {
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      toast.success('Link copied! 🔗');
    } catch {
      // Fallback for older browsers
      try {
        const ta = document.createElement('textarea');
        ta.value = url;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        toast.success('Link copied! 🔗');
      } catch {
        toast.error('Could not copy link');
      }
    }
  };

  return (
    <button
      onClick={handleCopy}
      className="flex items-center justify-center gap-2 px-4 rounded-xl bg-gray-900 hover:bg-gray-700 text-white text-sm font-bold transition shadow-sm min-h-[44px]"
      aria-label="Copy issue link to clipboard"
    >
      <Copy className="w-4 h-4" aria-hidden="true" />
      Copy Link
    </button>
  );
}
