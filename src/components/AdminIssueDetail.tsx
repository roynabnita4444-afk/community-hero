'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { ArrowLeft, Clock, User, MapPin, ShieldAlert, Sparkles, MessageSquare, Check, HelpCircle } from 'lucide-react';
import { StatusBadge } from './StatusBadge';
import { SeverityBadge } from './SeverityBadge';
import type { IssueWithProfile, CommentWithProfile, IssueStatus } from '@/types';
import type { IssueAIAnalysis } from '@/lib/gemini';

interface AdminIssueDetailProps {
  issue: IssueWithProfile;
  comments: CommentWithProfile[];
}

export default function AdminIssueDetail({ issue, comments }: AdminIssueDetailProps) {
  const router = useRouter();
  const [status, setStatus] = useState<IssueStatus>(issue.status);
  const [response, setResponse] = useState('');
  const [isUpdating, setIsUpdating] = useState(false);

  const mapsLink = `https://www.google.com/maps/search/?api=1&query=${issue.lat},${issue.lng}`;
  const reporterName = (issue.profiles as any)?.username || 'Anonymous';
  const aiAnalysis = issue.ai_analysis as unknown as IssueAIAnalysis | null;
  const formattedDate = new Date(issue.created_at).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  const handleUpdate = async (newStatus: IssueStatus, commentContent?: string) => {
    setIsUpdating(true);
    const toastId = toast.loading('Saving changes...');

    try {
      const res = await fetch('/api/admin/issue', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ids: [issue.id],
          status: newStatus,
          response: commentContent || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to update issue');
      }

      toast.success('Issue updated successfully!', { id: toastId });
      setStatus(newStatus);
      if (commentContent) {
        setResponse('');
      }
      router.refresh();
    } catch (err: any) {
      toast.error(err.message || 'An error occurred', { id: toastId });
    } finally {
      setIsUpdating(false);
    }
  };

  const handleQuickResolve = () => {
    handleUpdate('resolved', 'The issue has been marked resolved by the administrative panel.');
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 pb-20">
      {/* Back Link */}
      <Link
        href="/admin"
        className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-brand transition-colors mb-6 font-semibold"
      >
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        Back to admin list
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Issue details (8 cols) */}
        <div className="lg:col-span-8 flex flex-col gap-6">
          <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
            {/* Image */}
            {issue.image_url ? (
              <div className="relative w-full h-[300px] sm:h-[380px] border-b border-gray-100">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={issue.image_url}
                  alt={issue.title}
                  className="w-full h-full object-cover"
                />
              </div>
            ) : (
              <div className="relative w-full h-[180px] bg-slate-50 border-b border-gray-100 flex flex-col items-center justify-center text-gray-400 gap-2">
                <span className="text-2xl">📷</span>
                <span className="text-xs font-bold text-gray-400">No image uploaded</span>
              </div>
            )}

            <div className="p-6 sm:p-8">
              {/* Header Badges */}
              <div className="flex items-center justify-between gap-4 flex-wrap mb-4">
                <div className="flex gap-2 flex-wrap items-center">
                  <span className="px-3 py-1 rounded-full text-xs font-semibold bg-brand/10 text-brand border border-brand/20 uppercase tracking-wider">
                    {issue.category.replace('_', ' ')}
                  </span>
                  <SeverityBadge severity={issue.severity} />
                </div>
                <StatusBadge status={status} />
              </div>

              {/* Title & Description */}
              <h1 className="text-xl sm:text-2xl font-extrabold text-gray-900 mb-3">
                {issue.title}
              </h1>
              <p className="text-gray-600 text-sm sm:text-base leading-relaxed mb-6 whitespace-pre-line">
                {issue.description || 'No description provided.'}
              </p>

              {/* AI Card */}
              {aiAnalysis && (
                <div className="bg-slate-50 border border-slate-100 rounded-2xl p-5 mb-6">
                  <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-brand" />
                    Gemini Vision AI Analysis
                  </h3>
                  
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs">
                    <div>
                      <span className="text-gray-400 block font-medium">Confidence Match</span>
                      <span className="font-bold text-gray-700 text-sm">
                        {(aiAnalysis.confidence * 100).toFixed(0)}%
                      </span>
                    </div>
                    <div>
                      <span className="text-gray-400 block font-medium">Safety Risk</span>
                      <span className={`font-bold text-sm ${aiAnalysis.safety_risk ? 'text-red-600 flex items-center gap-1' : 'text-gray-700'}`}>
                        {aiAnalysis.safety_risk ? <ShieldAlert className="w-3.5 h-3.5" /> : null}
                        {aiAnalysis.safety_risk ? 'Safety Hazard' : 'No Immediate Risk'}
                      </span>
                    </div>
                    <div className="col-span-2 sm:col-span-1">
                      <span className="text-gray-400 block font-medium">Estimated Impact</span>
                      <span className="font-bold text-gray-700 text-sm truncate block" title={aiAnalysis.estimated_affected_people}>
                        {aiAnalysis.estimated_affected_people}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Meta Info Row */}
              <div className="flex flex-wrap gap-5 text-sm text-gray-500 border-t border-gray-100 pt-5 items-center justify-between">
                <div className="flex flex-wrap gap-5">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-full bg-slate-100 flex items-center justify-center">
                      <User className="w-3.5 h-3.5 text-gray-600" />
                    </div>
                    <span className="text-gray-700 font-semibold">{reporterName}</span>
                  </div>
                  <div className="flex items-center gap-1.5" suppressHydrationWarning>
                    <Clock className="w-4 h-4 text-gray-400" />
                    <span>Reported on {formattedDate}</span>
                  </div>
                  {issue.address && (
                    <a
                      href={mapsLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1.5 text-brand hover:underline font-semibold"
                      title="Open in Google Maps"
                    >
                      <MapPin className="w-4 h-4 shrink-0 text-brand" />
                      <span className="truncate max-w-[180px]">{issue.address}</span>
                    </a>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Comments List */}
          <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-6 sm:p-8">
            <h2 className="text-base font-bold text-gray-900 mb-6 flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-brand" aria-hidden="true" />
              Community Comments
            </h2>

            <div className="flex flex-col gap-4">
              {comments.length === 0 ? (
                <p className="text-sm text-gray-400 text-center py-6">
                  No updates or comments yet.
                </p>
              ) : (
                comments.map((comment) => {
                  const commenterName = (comment.profiles as any)?.username || 'anonymous';
                  const commentDate = new Date(comment.created_at).toLocaleString(undefined, {
                    dateStyle: 'medium',
                    timeStyle: 'short',
                  });

                  return (
                    <div key={comment.id} className={`flex gap-3 p-4 border rounded-2xl ${
                      comment.content.includes('[OFFICIAL RESPONSE]')
                        ? 'bg-brand/5 border-brand/20'
                        : 'bg-slate-50 border-slate-100'
                    }`}>
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs shrink-0 uppercase ${
                        comment.content.includes('[OFFICIAL RESPONSE]')
                          ? 'bg-brand text-white'
                          : 'bg-brand/10 text-brand'
                      }`}>
                        {commenterName.slice(0, 2)}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center justify-between gap-4 mb-1">
                          <span className="text-xs font-bold text-gray-800">
                            {commenterName}
                            {comment.content.includes('[OFFICIAL RESPONSE]') && (
                              <span className="ml-1.5 text-[9px] font-extrabold bg-brand text-white px-1.5 py-0.5 rounded uppercase tracking-wider">
                                Official
                              </span>
                            )}
                          </span>
                          <span className="text-[10px] text-gray-400" suppressHydrationWarning>{commentDate}</span>
                        </div>
                        <p className="text-sm text-gray-600 leading-relaxed whitespace-pre-wrap">{comment.content}</p>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Admin Actions Sidebar (4 cols) */}
        <div className="lg:col-span-4 flex flex-col gap-6">
          <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-6 flex flex-col gap-6">
            <div>
              <h2 className="text-base font-extrabold text-gray-900">Admin Actions</h2>
              <p className="text-xs text-gray-500 mt-0.5">Manage this report status and responses</p>
            </div>

            {/* Quick action Mark Resolved */}
            {status !== 'resolved' && (
              <button
                onClick={handleQuickResolve}
                disabled={isUpdating}
                className="w-full flex items-center justify-center gap-2 py-3 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold text-sm rounded-xl shadow-sm transition"
              >
                <Check className="w-4 h-4" />
                One-Click Resolve
              </button>
            )}

            <div className="border-t border-gray-100 pt-5 flex flex-col gap-4">
              {/* Status Selector */}
              <div className="flex flex-col gap-1.5">
                <label htmlFor="admin-status-select" className="text-xs font-bold text-gray-400 uppercase tracking-wider">
                  Update Status
                </label>
                <select
                  id="admin-status-select"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as IssueStatus)}
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm font-semibold text-gray-700 bg-gray-50 focus:outline-none focus:ring-2 focus:ring-brand focus:border-transparent"
                >
                  <option value="open">Open</option>
                  <option value="in_progress">In Progress</option>
                  <option value="resolved">Resolved</option>
                </select>
              </div>

              {/* Official Comment */}
              <div className="flex flex-col gap-1.5">
                <label htmlFor="admin-response-input" className="text-xs font-bold text-gray-400 uppercase tracking-wider">
                  Official Response
                </label>
                <textarea
                  id="admin-response-input"
                  value={response}
                  onChange={(e) => setResponse(e.target.value)}
                  placeholder="Provide updates on resolution efforts..."
                  rows={4}
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand focus:border-transparent transition resize-none"
                />
              </div>

              {/* Submit Changes */}
              <button
                onClick={() => handleUpdate(status, response)}
                disabled={isUpdating || (status === issue.status && !response.trim())}
                className="w-full flex items-center justify-center gap-1.5 py-3 bg-brand hover:bg-blue-700 disabled:opacity-50 text-white font-bold text-sm rounded-xl transition"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
