'use client';

import Image from 'next/image';
import Link from 'next/link';
import { ChevronUp, MapPin, Clock, User, Hammer, Landmark } from 'lucide-react';
import { StatusBadge } from './StatusBadge';
import { SeverityBadge } from './SeverityBadge';
import type { IssueWithProfile } from '@/types';

/** Returns which track an issue belongs to based on severity + upvotes */
function getIssueTrack(
  severity: string,
  upvotes: number,
  status: string
): 'community' | 'government' | 'resolved' {
  if (status === 'resolved') return 'resolved';
  if (severity === 'critical' || severity === 'high' || upvotes >= 10)
    return 'government';
  return 'community';
}

interface IssueCardProps {
  issue: IssueWithProfile;
  onUpvote?: (id: string) => void;
  hasUpvoted?: boolean;
}

function timeAgo(dateString?: string): string {
  if (!dateString) return 'unknown date';
  try {
    const seconds = Math.floor(
      (Date.now() - new Date(dateString).getTime()) / 1000
    );
    const intervals: [number, string][] = [
      [31536000, 'year'],
      [2592000, 'month'],
      [86400, 'day'],
      [3600, 'hour'],
      [60, 'minute'],
    ];
    for (const [secs, label] of intervals) {
      const count = Math.floor(seconds / secs);
      if (count >= 1) return `${count} ${label}${count > 1 ? 's' : ''} ago`;
    }
    return 'just now';
  } catch {
    return 'unknown date';
  }
}

const CATEGORY_LABELS: Record<string, string> = {
  pothole: 'Pothole',
  graffiti: 'Graffiti',
  broken_light: 'Broken Light',
  garbage: 'Garbage',
  flooding: 'Flooding',
  fallen_tree: 'Fallen Tree',
  broken_sign: 'Broken Sign',
  other: 'Other',
};

export function IssueCard({ issue, onUpvote, hasUpvoted = false }: IssueCardProps) {
  // Safe Fallbacks
  const issueId = issue?.id || '#';
  const title = issue?.title || 'Untitled Issue';
  const description = issue?.description || 'No description provided.';
  const category = issue?.category || 'other';
  const severity = issue?.severity || 'medium';
  const status = issue?.status || 'open';
  const upvotes = typeof issue?.upvotes === 'number' ? issue.upvotes : 0;
  const createdAt = issue?.created_at || '';
  const reporterName = issue?.profiles?.username || 'anonymous';
  const imageUrl = issue?.image_url || null;
  const address = issue?.address || null;

  return (
    <article className="group bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-all duration-200 overflow-hidden flex flex-col">
      {/* Image thumbnail */}
      {imageUrl ? (
        <Link href={`/issue/${issueId}`} className="block overflow-hidden h-44 relative">
          <Image
            src={imageUrl}
            alt={title}
            fill
            className="object-cover group-hover:scale-105 transition-transform duration-300"
            sizes="(max-width: 768px) 100vw, 400px"
          />
        </Link>
      ) : (
        <Link href={`/issue/${issueId}`} className="block overflow-hidden h-44 relative bg-slate-100 flex flex-col items-center justify-center text-gray-400 border-b border-gray-100 gap-1 hover:bg-slate-150 transition-colors">
          <span className="text-2xl" role="img" aria-label="Camera placeholder">📷</span>
          <span className="text-xs font-bold text-gray-400">No photo uploaded</span>
        </Link>
      )}

      <div className="flex flex-col flex-1 p-5 gap-3">
        {/* Badges row */}
        <div className="flex items-center gap-2 flex-wrap">
          <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-brand/10 text-brand border border-brand/20">
            {CATEGORY_LABELS[category] ?? category}
          </span>
          <SeverityBadge severity={severity} />
          <StatusBadge status={status} />
        </div>

        {/* Role track badge */}
        {(() => {
          const track = getIssueTrack(severity, upvotes, status);
          if (track === 'resolved') return null;
          return track === 'government' ? (
            <span className="inline-flex items-center gap-1.5 self-start px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
              <Landmark className="w-3 h-3" aria-hidden="true" />
              Needs Gov. Action
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 self-start px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
              <Hammer className="w-3 h-3" aria-hidden="true" />
              Community Fix
            </span>
          );
        })()}

        {/* Title */}
        <Link href={`/issue/${issueId}`}>
          <h2 className="text-base font-semibold text-gray-900 leading-snug hover:text-brand transition-colors line-clamp-2">
            {title}
          </h2>
        </Link>

        {/* Description excerpt */}
        <p className="text-sm text-gray-500 line-clamp-2 flex-1">
          {description}
        </p>

        {/* Footer */}
        <div className="flex items-center justify-between pt-1 border-t border-gray-50">
          {/* Reporter + time */}
          <div className="flex flex-col gap-0.5">
            <div className="flex items-center gap-1.5 text-xs text-gray-500">
              <User className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="font-medium text-gray-700">
                {reporterName}
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-gray-400">
              <Clock className="w-3.5 h-3.5" aria-hidden="true" />
              <span suppressHydrationWarning>{timeAgo(createdAt)}</span>
            </div>
            {address && (
              <div className="flex items-center gap-1.5 text-xs text-gray-400 mt-0.5">
                <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="truncate max-w-[160px]">{address}</span>
              </div>
            )}
          </div>

          {/* Upvote button */}
          <button
            onClick={() => onUpvote?.(issueId)}
            aria-label={`Upvote: ${upvotes} votes`}
            className={`flex flex-col items-center justify-center gap-0.5 px-3 rounded-xl border transition-all duration-150 min-h-[44px] min-w-[44px] ${
              hasUpvoted
                ? 'bg-brand text-white border-brand shadow-sm'
                : 'bg-gray-50 text-gray-600 border-gray-200 hover:bg-brand/10 hover:border-brand/30 hover:text-brand'
            }`}
          >
            <ChevronUp className="w-4 h-4" aria-hidden="true" />
            <span className="text-xs font-bold leading-none">
              {upvotes}
            </span>
          </button>
        </div>
      </div>
    </article>
  );
}
