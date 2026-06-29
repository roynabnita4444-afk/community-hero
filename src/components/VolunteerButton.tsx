'use client';

import { useState } from 'react';
import toast from 'react-hot-toast';
import { Users, X, ChevronDown, Loader2, CheckCircle2, Zap, Star } from 'lucide-react';

const SKILL_OPTIONS = [
  { value: 'manual_labor', label: '🔨 Manual Labor' },
  { value: 'equipment', label: '🚧 Equipment' },
  { value: 'funding', label: '💰 Funding' },
  { value: 'expertise', label: '🎓 Expertise / Knowledge' },
] as const;

type VolunteerSkill = (typeof SKILL_OPTIONS)[number]['value'];

interface VolunteerButtonProps {
  issueId: string;
  initialCount: number;
  isLoggedIn: boolean;
}

export function VolunteerButton({
  issueId,
  initialCount,
  isLoggedIn,
}: VolunteerButtonProps) {
  const [count, setCount] = useState(initialCount);
  const [hasVolunteered, setHasVolunteered] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [skill, setSkill] = useState<VolunteerSkill>('manual_labor');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const openModal = () => {
    if (!isLoggedIn) {
      toast.error('Please log in to volunteer');
      return;
    }
    if (hasVolunteered) return;
    setModalOpen(true);
  };

  const handleSubmit = async () => {
    if (submitting) return;
    setSubmitting(true);

    try {
      const res = await fetch('/api/volunteer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ issue_id: issueId, skill, message: message || undefined }),
      });

      const data = await res.json() as { success?: boolean; volunteer_count?: number; error?: string };

      if (!res.ok) {
        if (res.status === 409) {
          toast('You have already volunteered for this issue! 🙋', { icon: '✅' });
          setHasVolunteered(true);
          setModalOpen(false);
          return;
        }
        throw new Error(data.error ?? 'Failed to volunteer');
      }

      setCount(data.volunteer_count ?? count + 1);
      setHasVolunteered(true);
      setModalOpen(false);
      toast.success("You're now helping! The community thanks you 🙏");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Something went wrong';
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  // Community momentum banners
  const communityBanner =
    count >= 10 ? (
      <div className="flex items-center gap-2.5 rounded-2xl border border-purple-200 bg-gradient-to-r from-purple-50 to-pink-50 px-4 py-3 text-sm font-bold text-purple-800">
        <Zap className="w-4 h-4 text-purple-600 shrink-0" aria-hidden="true" />
        <span>⚡ COMMUNITY HERO MOMENT — {count} people united!</span>
      </div>
    ) : count >= 3 ? (
      <div className="flex items-center gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800">
        <Star className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
        <span>🌟 This community is taking action! Government should prioritize this!</span>
      </div>
    ) : null;

  return (
    <div className="flex flex-col gap-3">
      {/* Main volunteer button */}
      <button
        onClick={openModal}
        disabled={hasVolunteered}
        aria-label={hasVolunteered ? "You're already helping" : 'Volunteer to help'}
        className={`flex items-center justify-center gap-2.5 w-full py-3 px-5 rounded-2xl font-bold text-sm transition-all duration-150 border min-h-[44px] ${
          hasVolunteered
            ? 'bg-emerald-50 text-emerald-700 border-emerald-200 cursor-default'
            : 'bg-white hover:bg-blue-50 text-gray-800 border-gray-200 hover:border-brand hover:text-brand shadow-sm hover:shadow-md'
        }`}
      >
        <Users className="w-4 h-4" aria-hidden="true" />
        {hasVolunteered ? (
          <>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            You&apos;re helping!
          </>
        ) : (
          <>🙋 {count} {count === 1 ? 'person wants' : 'people want'} to help</>
        )}
      </button>

      {/* Community momentum banner */}
      {communityBanner}

      {/* Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm px-4"
          onClick={(e) => { if (e.target === e.currentTarget) setModalOpen(false); }}
          role="dialog"
          aria-modal="true"
          aria-label="Volunteer to help"
        >
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden">
            {/* Modal header */}
            <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100">
              <div>
                <h2 className="text-base font-extrabold text-gray-900">
                  🙋 I Want to Help!
                </h2>
                <p className="text-xs text-gray-400 mt-0.5">
                  Tell the community how you can contribute
                </p>
              </div>
              <button
                onClick={() => setModalOpen(false)}
                className="w-11 h-11 flex items-center justify-center rounded-lg hover:bg-gray-100 text-gray-500 transition-colors"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal body */}
            <div className="px-6 py-5 flex flex-col gap-4">
              {/* Skill dropdown */}
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="volunteer-skill"
                  className="text-xs font-bold text-gray-700 uppercase tracking-wide"
                >
                  How can you help? *
                </label>
                <div className="relative">
                  <select
                    id="volunteer-skill"
                    value={skill}
                    onChange={(e) => setSkill(e.target.value as VolunteerSkill)}
                    className="w-full appearance-none bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 pr-10 text-sm font-medium text-gray-800 focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand transition min-h-[44px]"
                  >
                    {SKILL_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none"
                    aria-hidden="true"
                  />
                </div>
              </div>

              {/* Message textarea */}
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="volunteer-message"
                  className="text-xs font-bold text-gray-700 uppercase tracking-wide"
                >
                  Describe how you can help
                  <span className="text-gray-400 font-normal ml-1">(optional)</span>
                </label>
                <textarea
                  id="volunteer-message"
                  value={message}
                  onChange={(e) => setMessage(e.target.value.slice(0, 300))}
                  placeholder="e.g. I have a truck and can help clear debris this weekend..."
                  rows={3}
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand transition resize-none"
                />
                <p className="text-[10px] text-gray-400 text-right">
                  {message.length}/300
                </p>
              </div>
            </div>

            {/* Modal footer */}
            <div className="px-6 pb-6 flex gap-3">
              <button
                onClick={() => setModalOpen(false)}
                className="flex-1 py-2.5 rounded-xl border border-gray-200 text-sm font-semibold text-gray-600 hover:bg-gray-50 transition min-h-[44px] flex items-center justify-center"
              >
                Cancel
              </button>
              <button
                onClick={handleSubmit}
                disabled={submitting}
                className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl bg-brand hover:bg-blue-700 text-white text-sm font-bold transition disabled:opacity-60 min-h-[44px]"
              >
                {submitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  '🙋 I Want to Help!'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
