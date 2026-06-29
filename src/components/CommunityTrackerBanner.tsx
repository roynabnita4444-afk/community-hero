import { Hammer, Landmark, ArrowRight } from 'lucide-react';

interface CommunityTrackerBannerProps {
  /** compact = slim inline bar; full = two-column card */
  variant?: 'compact' | 'full';
  className?: string;
}

export function CommunityTrackerBanner({
  variant = 'full',
  className = '',
}: CommunityTrackerBannerProps) {
  if (variant === 'compact') {
    return (
      <div
        className={`flex items-center gap-3 rounded-2xl border border-gray-100 bg-white px-5 py-3 shadow-sm text-sm ${className}`}
      >
        <span className="flex items-center gap-1.5 font-semibold text-emerald-600">
          <Hammer className="w-4 h-4" aria-hidden="true" />
          Community fixes small issues
        </span>
        <span className="text-gray-300 select-none">·</span>
        <span className="flex items-center gap-1.5 font-semibold text-amber-600">
          <Landmark className="w-4 h-4" aria-hidden="true" />
          Big issues pressure Government to act
        </span>
      </div>
    );
  }

  return (
    <div
      className={`grid grid-cols-1 sm:grid-cols-2 gap-4 ${className}`}
      role="region"
      aria-label="How Community Hero works"
    >
      {/* Community Track */}
      <div className="relative overflow-hidden rounded-2xl border border-emerald-100 bg-gradient-to-br from-emerald-50 to-teal-50 p-5 flex flex-col gap-3">
        <div className="absolute -top-6 -right-6 w-24 h-24 rounded-full bg-emerald-100/40" />
        <div className="w-10 h-10 rounded-xl bg-emerald-500 flex items-center justify-center shadow-sm">
          <Hammer className="w-5 h-5 text-white" aria-hidden="true" />
        </div>
        <div>
          <p className="text-[10px] font-bold text-emerald-600 uppercase tracking-widest mb-1">
            Community Track
          </p>
          <h3 className="text-base font-extrabold text-gray-900 leading-snug">
            Neighbors fixing small issues
          </h3>
          <p className="text-sm text-gray-600 mt-1.5 leading-relaxed">
            Potholes, broken lights, litter — local volunteers step in and fix
            what they can, fast.
          </p>
        </div>
        <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-600 mt-auto">
          Low &amp; medium severity
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </div>
      </div>

      {/* Government Track */}
      <div className="relative overflow-hidden rounded-2xl border border-amber-100 bg-gradient-to-br from-amber-50 to-orange-50 p-5 flex flex-col gap-3">
        <div className="absolute -top-6 -right-6 w-24 h-24 rounded-full bg-amber-100/40" />
        <div className="w-10 h-10 rounded-xl bg-amber-500 flex items-center justify-center shadow-sm">
          <Landmark className="w-5 h-5 text-white" aria-hidden="true" />
        </div>
        <div>
          <p className="text-[10px] font-bold text-amber-600 uppercase tracking-widest mb-1">
            Government Track
          </p>
          <h3 className="text-base font-extrabold text-gray-900 leading-snug">
            Civic pressure forces action
          </h3>
          <p className="text-sm text-gray-600 mt-1.5 leading-relaxed">
            When enough citizens upvote an issue, it escalates — putting
            pressure on officials to respond.
          </p>
        </div>
        <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-600 mt-auto">
          High severity or many upvotes
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </div>
      </div>
    </div>
  );
}
