'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import toast from 'react-hot-toast';
import {
  AlertTriangle, Clock, CheckCircle, TrendingUp, Plus, Filter,
  Camera, Users, ShieldCheck, Hammer, Landmark, ArrowRight,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { IssueCard } from '@/components/IssueCard';
import type { IssueWithProfile } from '@/types';

type StatsType = {
  open: number;
  inProgress: number;
  resolved: number;
  thisWeek: number;
  total: number;
};

const CATEGORIES = [
  { id: 'all', label: 'All Issues', value: null },
  { id: 'pothole', label: 'Potholes', value: 'pothole' },
  { id: 'water_leakage', label: 'Water Leaks', value: 'water_leakage' },
  { id: 'streetlight', label: 'Streetlights', value: 'streetlight' },
  { id: 'waste_management', label: 'Waste Mgmt', value: 'waste_management' },
];

const HOW_IT_WORKS = [
  {
    step: '01',
    icon: Camera,
    title: 'Spot & Report',
    description: 'See a problem? Snap a photo, drop a pin, and describe it. Takes 60 seconds.',
    color: 'bg-blue-600',
    border: 'border-blue-100',
    bg: 'bg-blue-50',
    text: 'text-blue-700',
  },
  {
    step: '02',
    icon: Hammer,
    title: 'Community Acts',
    description: 'Small issues get fixed by local volunteers. Upvote to amplify visibility.',
    color: 'bg-emerald-600',
    border: 'border-emerald-100',
    bg: 'bg-emerald-50',
    text: 'text-emerald-700',
  },
  {
    step: '03',
    icon: Landmark,
    title: 'Government Responds',
    description: 'High-severity or highly-upvoted issues get escalated — forcing officials to act.',
    color: 'bg-amber-500',
    border: 'border-amber-100',
    bg: 'bg-amber-50',
    text: 'text-amber-700',
  },
];

export default function HomePage() {
  const [issues, setIssues] = useState<IssueWithProfile[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [userUpvotes, setUserUpvotes] = useState<Set<string>>(new Set());
  const [renderError, setRenderError] = useState<Error | null>(null);

  const [stats, setStats] = useState<StatsType>({
    open: 0, inProgress: 0, resolved: 0, thisWeek: 0, total: 0,
  });

  // Fetch Stats
  const fetchStats = async () => {
    try {
      const res = await fetch('/api/stats');
      if (res.ok) {
        const data = await res.json();
        setStats(data);
      }
    } catch (err) {
      console.warn('Failed to fetch stats:', err);
    }
  };

  // Fetch Issues
  const fetchIssues = async (category: string | null) => {
    setLoading(true);
    try {
      let url = '/api/issues?status=open&limit=30';
      if (category) url += `&category=${category}`;
      const res = await fetch(url);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to fetch issues');
      setIssues(data.issues || []);
    } catch (err: any) {
      toast.error(err.message || 'Error loading issue feed');
      setRenderError(err);
    } finally {
      setLoading(false);
    }
  };

  // Fetch User Votes
  const fetchUserVotes = async () => {
    try {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { data, error } = await supabase
        .from('issue_votes')
        .select('issue_id')
        .eq('user_id', user.id);
      if (data && !error) {
        setUserUpvotes(new Set(data.map((v) => v.issue_id)));
      }
    } catch (err) {
      console.warn('Failed to load user votes:', err);
    }
  };

  // Handle Upvoting
  const handleUpvote = async (issueId: string) => {
    try {
      const res = await fetch('/api/upvote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ issueId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to upvote');

      setIssues((prev) =>
        prev.map((issue) =>
          issue.id === issueId ? { ...issue, upvotes: data.upvotes } : issue
        )
      );
      setUserUpvotes((prev) => {
        const next = new Set(prev);
        data.upvoted ? next.add(issueId) : next.delete(issueId);
        return next;
      });
      toast.success(data.upvoted ? 'Upvoted!' : 'Upvote removed');
    } catch (err: any) {
      toast.error(err.message || 'Please log in to upvote');
    }
  };

  useEffect(() => {
    try {
      fetchStats();
      fetchUserVotes();
    } catch (err: any) {
      console.error('[HomePage init error]', err);
    }
  }, []);

  useEffect(() => {
    try {
      fetchIssues(activeCategory);
    } catch (err: any) {
      setRenderError(err);
    }
  }, [activeCategory]);

  // Supabase Realtime Subscription
  useEffect(() => {
    const supabase = createClient();
    let channel: any;
    try {
      channel = supabase
        .channel('public-realtime-issues')
        .on(
          'postgres_changes',
          { event: 'INSERT', schema: 'public', table: 'issues' },
          async (payload) => {
            try {
              const newIssueId = payload.new?.id;
              if (!newIssueId) return;
              const { data, error } = await supabase
                .from('issues')
                .select(`
                  id, user_id, title, description, category, severity, status,
                  lat, lng, address, image_url, ai_analysis, upvotes, created_at, updated_at,
                  profiles ( username, avatar_url )
                `)
                .eq('id', newIssueId)
                .single();
              if (error) throw error;
              if (data) {
                setIssues((prev) => {
                  if (prev.some((issue) => issue.id === data.id)) return prev;
                  if (activeCategory && data.category !== activeCategory) return prev;
                  setStats((s) => ({ ...s, open: (s.open || 0) + 1, total: (s.total || 0) + 1 }));
                  return [data as unknown as IssueWithProfile, ...prev];
                });
              }
            } catch (err) {
              console.warn('[Realtime INSERT handler error]', err);
            }
          }
        )
        .subscribe((status, err) => {
          if (status === 'CHANNEL_ERROR' || err) {
            console.warn('[Supabase Realtime Channel Error]', err || status);
          }
        });
    } catch (err) {
      console.warn('Failed to initialize Realtime subscription:', err);
    }
    return () => {
      if (channel) {
        try { supabase.removeChannel(channel); } catch (err) {
          console.warn('Failed to remove Realtime channel:', err);
        }
      }
    };
  }, [activeCategory]);

  const STATS_CARDS = [
    { icon: AlertTriangle, label: 'Open Issues', value: stats.open, color: 'text-blue-600', bg: 'bg-blue-50' },
    { icon: Clock, label: 'In Progress', value: stats.inProgress, color: 'text-amber-600', bg: 'bg-amber-50' },
    { icon: CheckCircle, label: 'Resolved', value: stats.resolved, color: 'text-emerald-600', bg: 'bg-emerald-50' },
    { icon: TrendingUp, label: 'This Week', value: stats.thisWeek, color: 'text-purple-600', bg: 'bg-purple-50' },
  ];

  if (renderError) {
    return (
      <div className="max-w-md mx-auto my-12 text-center p-8 bg-white border border-red-100 rounded-3xl shadow-lg">
        <AlertTriangle className="w-12 h-12 text-red-500 mx-auto mb-4" />
        <h2 className="text-lg font-bold text-gray-900 mb-2">Failed to load feed</h2>
        <p className="text-sm text-gray-500 mb-6 leading-relaxed">
          {renderError.message || 'An unexpected error occurred.'}
        </p>
        <button
          onClick={() => { setRenderError(null); fetchIssues(activeCategory); }}
          className="px-5 py-2.5 bg-brand hover:bg-blue-700 text-white font-bold text-sm rounded-xl transition"
        >
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 relative min-h-[calc(100vh-4rem)] pb-24">

      {/* ── HERO ── */}
      <section className="mb-10">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-blue-950 to-blue-900 px-8 py-12 sm:py-16 text-white shadow-2xl">
          {/* Decorative blobs */}
          <div className="absolute -top-16 -right-16 w-72 h-72 rounded-full bg-white/5 blur-2xl pointer-events-none" />
          <div className="absolute -bottom-12 -left-8 w-56 h-56 rounded-full bg-blue-400/10 blur-xl pointer-events-none" />

          <div className="relative z-10 max-w-2xl">
            {/* Pill label */}
            <span className="inline-block px-3 py-1.5 rounded-full bg-white/15 text-xs font-bold mb-5 backdrop-blur-sm border border-white/20 tracking-wide">
              🏙️ Citizens + Government working together
            </span>

            <h1 className="text-3xl sm:text-5xl font-extrabold mb-4 leading-tight tracking-tight">
              Make your community<br />
              <span className="text-blue-300">a better place.</span>
            </h1>

            <p className="text-white/75 max-w-lg text-sm sm:text-base leading-relaxed mb-8">
              Report civic issues in seconds. Small ones get fixed by your
              neighbors. Big ones get escalated — forcing government to act.
            </p>

            {/* Dual-track CTA pills */}
            <div className="flex flex-wrap gap-3">
              <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 text-sm font-semibold">
                <Hammer className="w-4 h-4" aria-hidden="true" />
                Community fixes small issues
              </div>
              <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500/20 border border-amber-400/30 text-amber-300 text-sm font-semibold">
                <Landmark className="w-4 h-4" aria-hidden="true" />
                Big issues pressure government
              </div>
            </div>
          </div>

          {/* Floating report button inside hero */}
          <Link
            href="/report"
            className="absolute bottom-6 right-6 hidden sm:flex items-center gap-2 px-5 py-3 bg-white text-brand font-bold text-sm rounded-2xl shadow-lg hover:shadow-xl hover:bg-blue-50 transition duration-150 group"
            aria-label="Report a new issue"
          >
            <Plus className="w-5 h-5 transition-transform group-hover:rotate-90 duration-200" />
            Report Issue
          </Link>
        </div>
      </section>

      {/* ── HOW IT WORKS ── */}
      <section className="mb-10">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="text-lg font-extrabold text-gray-900">How it works</h2>
            <p className="text-sm text-gray-400 mt-0.5">
              From report to resolution — two tracks, one mission
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {HOW_IT_WORKS.map((item) => (
            <div
              key={item.step}
              className={`relative overflow-hidden rounded-2xl border ${item.border} ${item.bg} p-5 flex flex-col gap-3`}
            >
              {/* Step number watermark */}
              <span className="absolute top-3 right-4 text-5xl font-black text-black/5 select-none leading-none">
                {item.step}
              </span>

              <div className={`w-10 h-10 rounded-xl ${item.color} flex items-center justify-center shadow-sm shrink-0`}>
                <item.icon className="w-5 h-5 text-white" aria-hidden="true" />
              </div>

              <div>
                <h3 className="font-extrabold text-gray-900 text-sm mb-1">{item.title}</h3>
                <p className="text-xs text-gray-600 leading-relaxed">{item.description}</p>
              </div>

              {item.step !== '03' && (
                <ArrowRight
                  className={`absolute -right-2 top-1/2 -translate-y-1/2 w-5 h-5 ${item.text} hidden sm:block z-10`}
                  aria-hidden="true"
                />
              )}
            </div>
          ))}
        </div>
      </section>

      {/* ── STATS ── */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
        {STATS_CARDS.map((stat) => (
          <div
            key={stat.label}
            className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 flex flex-col gap-2"
          >
            <div className={`w-8 h-8 rounded-lg ${stat.bg} flex items-center justify-center`}>
              <stat.icon className={`w-4 h-4 ${stat.color}`} aria-hidden="true" />
            </div>
            <p className="text-2xl font-extrabold text-gray-900">
              {loading && stats.total === 0 ? '—' : (stat.value || 0)}
            </p>
            <p className="text-xs text-gray-500 font-semibold">{stat.label}</p>
          </div>
        ))}
      </section>

      {/* ── DUAL TRACK EXPLAINER BANNER ── */}
      <section className="mb-10">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Community Track */}
          <div className="flex items-center gap-4 rounded-2xl border border-emerald-100 bg-emerald-50 px-5 py-4">
            <div className="w-10 h-10 rounded-xl bg-emerald-500 flex items-center justify-center shadow-sm shrink-0">
              <Hammer className="w-5 h-5 text-white" aria-hidden="true" />
            </div>
            <div>
              <p className="text-[10px] font-bold text-emerald-600 uppercase tracking-widest">Community Track</p>
              <p className="text-sm font-bold text-gray-900">Low &amp; medium issues</p>
              <p className="text-xs text-gray-500 mt-0.5">Fixed by local neighborhood volunteers</p>
            </div>
          </div>

          {/* Government Track */}
          <div className="flex items-center gap-4 rounded-2xl border border-amber-100 bg-amber-50 px-5 py-4">
            <div className="w-10 h-10 rounded-xl bg-amber-500 flex items-center justify-center shadow-sm shrink-0">
              <Landmark className="w-5 h-5 text-white" aria-hidden="true" />
            </div>
            <div>
              <p className="text-[10px] font-bold text-amber-600 uppercase tracking-widest">Government Track</p>
              <p className="text-sm font-bold text-gray-900">High / critical issues + 10+ upvotes</p>
              <p className="text-xs text-gray-500 mt-0.5">Escalated to pressure officials to act</p>
            </div>
          </div>
        </div>
      </section>

      {/* ── ISSUE FEED ── */}
      <section>
        {/* Filter bar */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between mb-6 pb-4 border-b border-gray-100">
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-gray-400" />
            <h2 className="text-lg font-bold text-gray-900">Active Issues</h2>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-1">
            {CATEGORIES.map((category) => (
              <button
                key={category.id}
                onClick={() => setActiveCategory(category.value)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors min-h-[44px] flex items-center justify-center ${
                  activeCategory === category.value
                    ? 'bg-brand text-white shadow-sm'
                    : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'
                }`}
              >
                {category.label}
              </button>
            ))}
          </div>
        </div>

        {/* Issue Grid or State */}
        {loading && (!issues || issues.length === 0) ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden animate-pulse flex flex-col h-80"
              >
                <div className="h-44 bg-gray-100" />
                <div className="p-5 flex flex-col gap-3 flex-1">
                  <div className="flex gap-2">
                    <div className="h-5 w-20 bg-gray-100 rounded-full" />
                    <div className="h-5 w-16 bg-gray-100 rounded-full" />
                  </div>
                  <div className="h-4 bg-gray-100 rounded w-3/4" />
                  <div className="h-3 bg-gray-100 rounded w-full flex-1" />
                </div>
              </div>
            ))}
          </div>
        ) : (!issues || issues.length === 0) ? (
          <div className="flex flex-col items-center justify-center py-16 px-4 bg-white rounded-3xl border border-gray-100 shadow-sm text-center">
            <div className="w-16 h-16 rounded-full bg-blue-50 flex items-center justify-center text-brand mb-4">
              <ShieldCheck className="w-8 h-8" />
            </div>
            <h3 className="text-base font-bold text-gray-900 mb-1">No issues reported yet</h3>
            <p className="text-sm text-gray-500 max-w-sm mb-5">
              Be the first civic hero in your neighborhood to file a report. Click below to start!
            </p>
            <Link
              href="/report"
              className="inline-flex items-center gap-2 px-4 py-2 bg-brand hover:bg-blue-700 text-white text-sm font-semibold rounded-xl transition min-h-[44px]"
            >
              <Plus className="w-4 h-4" />
              Report Issue
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {issues.map((issue) => (
              <IssueCard
                key={issue?.id || Math.random().toString()}
                issue={issue}
                onUpvote={handleUpvote}
                hasUpvoted={userUpvotes.has(issue?.id)}
              />
            ))}
          </div>
        )}
      </section>

      {/* Floating Action Button (mobile) */}
      <Link
        href="/report"
        className="fixed bottom-6 right-6 z-40 flex items-center justify-center gap-2 px-5 py-3 bg-brand hover:bg-blue-700 text-white rounded-2xl shadow-xl hover:shadow-2xl transition duration-150 group font-bold text-sm sm:hidden min-h-[44px]"
        aria-label="Report new issue"
      >
        <Plus className="w-5 h-5 transition-transform group-hover:rotate-90 duration-200" />
        Report Issue
      </Link>
    </div>
  );
}
