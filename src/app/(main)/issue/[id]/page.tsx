import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft, MapPin, Clock, User, MessageSquare, ShieldAlert,
  Sparkles, Hammer, Landmark, Share2,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { StatusBadge } from '@/components/StatusBadge';
import { SeverityBadge } from '@/components/SeverityBadge';
import { UpvoteButton } from '@/components/UpvoteButton';
import { CommentForm } from '@/components/CommentForm';
import { VolunteerButton } from '@/components/VolunteerButton';
import { PetitionButton } from '@/components/PetitionButton';
import { CopyLinkButton } from '@/components/CopyLinkButton';
import type { IssueAIAnalysis } from '@/lib/gemini';

interface IssueDetailPageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: IssueDetailPageProps): Promise<Metadata> {
  const { id } = await params;
  return {
    title: `Issue #${id.slice(0, 8)} — Community Hero`,
    description: 'View the details, location, and status updates for this civic issue.',
  };
}

export default async function IssueDetailPage({ params }: IssueDetailPageProps) {
  const { id } = await params;
  const supabase = await createClient();

  // 1. Fetch issue + new columns
  const { data: issue, error: issueError } = await supabase
    .from('issues')
    .select(`
      id, user_id, title, description, category, severity, status,
      lat, lng, address, image_url, ai_analysis, upvotes, created_at, updated_at,
      volunteer_count, signatures,
      profiles ( username, avatar_url )
    `)
    .eq('id', id)
    .maybeSingle();

  if (issueError || !issue) notFound();

  // 2. Fetch comments
  const { data: comments, error: commentsError } = await supabase
    .from('comments')
    .select('id, issue_id, user_id, content, created_at, profiles ( username, avatar_url )')
    .eq('issue_id', id)
    .order('created_at', { ascending: true });

  if (commentsError) console.error('[IssueDetailPage comments]', commentsError);

  // 3. Auth + user-specific state
  const { data: { user } } = await supabase.auth.getUser();
  const isLoggedIn = !!user;

  // Check if user already signed
  let hasSigned = false;
  if (user) {
    const { data: sig } = await supabase
      .from('issue_signatures')
      .select('id')
      .eq('issue_id', id)
      .eq('user_id', user.id)
      .maybeSingle();
    hasSigned = !!sig;
  }

  // ── Derived values ────────────────────────────────────────────────────────
  const mapsLink = `https://www.google.com/maps/search/?api=1&query=${issue.lat ?? 0},${issue.lng ?? 0}`;
  const reporterName = (issue.profiles as { username?: string } | null)?.username ?? 'Anonymous';
  const volunteerCount = (issue.volunteer_count as number | null) ?? 0;
  const sigCount = (issue.signatures as number | null) ?? 0;

  const issueUrl = `${process.env.NEXT_PUBLIC_SITE_URL ?? 'https://community-hero.vercel.app'}/issue/${id}`;
  const shareText = `⚠️ Civic issue ignored for ${
    Math.floor((Date.now() - new Date(issue.created_at).getTime()) / 86_400_000)
  } days! "${issue.title}" at ${issue.address ?? 'unknown location'}. ${issue.upvotes ?? 0} citizens upvoted. Demand action: ${issueUrl}`;

  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(shareText)}`;
  const twitterUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText + ' #CommunityHero #CivicIssue')}`;

  // ── Shame / urgency timer ─────────────────────────────────────────────────
  const daysSinceReport = Math.floor(
    (Date.now() - new Date(issue.created_at).getTime()) / 86_400_000
  );
  const isOpen = issue.status !== 'resolved';

  let shameBanner: 'critical' | 'warning' | null = null;
  if (isOpen && daysSinceReport >= 7) shameBanner = 'critical';
  else if (isOpen && daysSinceReport >= 3) shameBanner = 'warning';

  // ── Track banner (community vs government) ────────────────────────────────
  const isEscalated =
    issue.severity === 'critical' ||
    issue.severity === 'high' ||
    (issue.upvotes ?? 0) >= 10;

  // ── AI analysis ──────────────────────────────────────────────────────────
  let aiAnalysis: IssueAIAnalysis | null = null;
  if (issue.ai_analysis) {
    try { aiAnalysis = issue.ai_analysis as unknown as IssueAIAnalysis; } catch { /* noop */ }
  }

  // ── Date formatting ───────────────────────────────────────────────────────
  let formattedDate = 'Unknown date';
  if (issue.created_at) {
    try {
      formattedDate = new Date(issue.created_at).toLocaleString(undefined, {
        dateStyle: 'medium', timeStyle: 'short',
      });
    } catch {
      formattedDate = new Date(issue.created_at).toLocaleDateString();
    }
  }

  const commentsList = comments ?? [];

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 pb-24">
      {/* Back Link */}
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-brand transition-colors mb-6 font-semibold min-h-[44px]"
      >
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        Back to feed
      </Link>

      {/* ── SHAME BANNER ── */}
      {shameBanner === 'critical' && (
        <div className="flex items-center gap-3 rounded-2xl border border-red-300 bg-red-50 px-5 py-4 mb-5 animate-pulse">
          <span className="text-2xl shrink-0" role="img" aria-label="alarm">🚨</span>
          <div>
            <p className="text-sm font-extrabold text-red-700 uppercase tracking-wide">
              IGNORED FOR {daysSinceReport} DAYS
            </p>
            <p className="text-sm text-red-600 mt-0.5">
              Authorities have not responded to this civic issue!
            </p>
          </div>
        </div>
      )}
      {shameBanner === 'warning' && (
        <div className="flex items-center gap-3 rounded-2xl border border-orange-200 bg-orange-50 px-5 py-4 mb-5">
          <span className="text-2xl shrink-0" role="img" aria-label="hourglass">⏳</span>
          <div>
            <p className="text-sm font-extrabold text-orange-700 uppercase tracking-wide">
              {daysSinceReport} days without action
            </p>
            <p className="text-sm text-orange-600 mt-0.5">
              The community is still waiting for a response.
            </p>
          </div>
        </div>
      )}

      {/* ── MAIN ISSUE CARD ── */}
      <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden mb-6">
        {/* Image */}
        {issue.image_url ? (
          <div className="relative w-full h-[320px] sm:h-[400px] border-b border-gray-100">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={issue.image_url} alt={issue.title ?? 'Civic Issue'} className="w-full h-full object-cover" />
          </div>
        ) : (
          <div className="relative w-full h-[200px] sm:h-[250px] bg-slate-50 border-b border-gray-100 flex flex-col items-center justify-center text-gray-400 gap-2">
            <span className="text-3xl" role="img" aria-label="Camera">📷</span>
            <span className="text-xs font-bold text-gray-400">No image uploaded</span>
          </div>
        )}

        <div className="p-6 sm:p-8">
          {/* Badges row */}
          <div className="flex items-center justify-between gap-4 flex-wrap mb-4">
            <div className="flex gap-2 flex-wrap items-center">
              <span className="px-3 py-1 rounded-full text-xs font-semibold bg-brand/10 text-brand border border-brand/20 uppercase tracking-wider">
                {(issue.category ?? 'other').replace('_', ' ')}
              </span>
              <SeverityBadge severity={issue.severity ?? 'medium'} />
            </div>
            <StatusBadge status={issue.status ?? 'open'} />
          </div>

          {/* Title */}
          <h1 className="text-xl sm:text-2xl font-extrabold text-gray-900 mb-3">
            {issue.title ?? 'Untitled Issue'}
          </h1>

          {/* ── Track Escalation Banner ── */}
          {!isOpen ? null : isEscalated ? (
            <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3.5 mb-6">
              <div className="w-8 h-8 rounded-lg bg-amber-500 flex items-center justify-center shrink-0 mt-0.5">
                <Landmark className="w-4 h-4 text-white" aria-hidden="true" />
              </div>
              <div>
                <p className="text-xs font-extrabold text-amber-700 uppercase tracking-widest mb-0.5">
                  🏛️ Government Track — Escalated
                </p>
                <p className="text-sm text-amber-800 leading-relaxed">
                  This issue has been escalated. Your upvotes are putting pressure on local officials.
                </p>
              </div>
            </div>
          ) : (
            <div className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3.5 mb-6">
              <div className="w-8 h-8 rounded-lg bg-emerald-500 flex items-center justify-center shrink-0 mt-0.5">
                <Hammer className="w-4 h-4 text-white" aria-hidden="true" />
              </div>
              <div>
                <p className="text-xs font-extrabold text-emerald-700 uppercase tracking-widest mb-0.5">
                  🔨 Community Track — Volunteer Fix
                </p>
                <p className="text-sm text-emerald-800 leading-relaxed">
                  This is a community-scale issue. Upvote to escalate to government if needed.
                </p>
              </div>
            </div>
          )}

          {/* Description */}
          <p className="text-gray-600 text-sm sm:text-base leading-relaxed mb-6 whitespace-pre-line">
            {issue.description ?? 'No description provided.'}
          </p>

          {/* AI Analysis */}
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
                    {typeof aiAnalysis.confidence === 'number'
                      ? `${(aiAnalysis.confidence * 100).toFixed(0)}%`
                      : 'N/A'}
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
                  <span className="font-bold text-gray-700 text-sm truncate block" title={aiAnalysis.estimated_affected_people ?? ''}>
                    {aiAnalysis.estimated_affected_people ?? 'Unknown'}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Meta row */}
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
                >
                  <MapPin className="w-4 h-4 shrink-0 text-brand" />
                  <span className="truncate max-w-[200px]">{issue.address}</span>
                </a>
              )}
            </div>
            <div className="shrink-0">
              <UpvoteButton issueId={issue.id} initialUpvotes={issue.upvotes ?? 0} />
            </div>
          </div>
        </div>
      </div>

      {/* ── ACTION SIDEBAR ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
        {/* Volunteer */}
        <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-5">
          <h2 className="text-sm font-extrabold text-gray-900 mb-3 flex items-center gap-2">
            <span className="text-base">🙋</span> Volunteer to Help
          </h2>
          <VolunteerButton
            issueId={issue.id}
            initialCount={volunteerCount}
            isLoggedIn={isLoggedIn}
          />
        </div>

        {/* Petition */}
        <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-5">
          <h2 className="text-sm font-extrabold text-gray-900 mb-3 flex items-center gap-2">
            <span className="text-base">✍️</span> Demand Government Action
          </h2>
          <PetitionButton
            issueId={issue.id}
            initialSignatures={sigCount}
            initialHasSigned={hasSigned}
            isLoggedIn={isLoggedIn}
          />
        </div>
      </div>

      {/* ── SPREAD THE WORD ── */}
      <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-6 mb-6">
        <h2 className="text-sm font-extrabold text-gray-900 mb-4 flex items-center gap-2">
          <Share2 className="w-4 h-4 text-brand" aria-hidden="true" />
          Spread the Word
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {/* WhatsApp */}
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 px-4 rounded-xl bg-[#25D366] hover:bg-[#1da852] text-white text-sm font-bold transition shadow-sm min-h-[44px]"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
            </svg>
            WhatsApp
          </a>

          {/* Twitter / X */}
          <a
            href={twitterUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 px-4 rounded-xl bg-black hover:bg-gray-800 text-white text-sm font-bold transition shadow-sm min-h-[44px]"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.748l7.73-8.835L1.254 2.25H8.08l4.26 5.632zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
            </svg>
            Share on X
          </a>

          {/* Copy Link */}
          <CopyLinkButton url={issueUrl} />
        </div>
      </div>

      {/* ── COMMENTS SECTION ── */}
      <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-6 sm:p-8">
        <h2 className="text-base font-bold text-gray-900 mb-6 flex items-center gap-2">
          <MessageSquare className="w-5 h-5 text-brand" aria-hidden="true" />
          Updates &amp; Comments
        </h2>

        <div className="flex flex-col gap-4 mb-6">
          {commentsList.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-6">
              No updates or comments yet.
            </p>
          ) : (
            commentsList.map((comment) => {
              const commenterName =
                (comment.profiles as { username?: string } | null)?.username ?? 'Anonymous';

              let commentDate = 'Unknown date';
              if (comment.created_at) {
                try {
                  commentDate = new Date(comment.created_at).toLocaleString(undefined, {
                    dateStyle: 'medium', timeStyle: 'short',
                  });
                } catch {
                  commentDate = new Date(comment.created_at).toLocaleDateString();
                }
              }

              return (
                <div key={comment.id} className="flex gap-3 p-4 bg-slate-50 border border-slate-100 rounded-2xl">
                  <div className="w-8 h-8 rounded-full bg-brand/10 text-brand flex items-center justify-center font-bold text-xs shrink-0 uppercase">
                    {commenterName.slice(0, 2)}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between gap-4 mb-1">
                      <span className="text-xs font-bold text-gray-800">{commenterName}</span>
                      <span className="text-[10px] text-gray-400" suppressHydrationWarning>{commentDate}</span>
                    </div>
                    <p className="text-sm text-gray-600 leading-relaxed whitespace-pre-wrap">{comment.content}</p>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <CommentForm issueId={issue.id} isLoggedIn={isLoggedIn} />
      </div>
    </div>
  );
}

