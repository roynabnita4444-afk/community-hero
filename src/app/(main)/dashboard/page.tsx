import type { Metadata } from 'next';
import { Trophy, Medal, Users, CheckCircle2, AlertTriangle, TrendingUp, Sparkles, Hammer, Landmark } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { CATEGORY_LABELS } from '@/lib/validations';

export const metadata: Metadata = {
  title: 'Dashboard — Community Hero',
  description: 'Track community stats and civic impact leaderboard.',
};

export const revalidate = 0; // Fresh stats on load

export default async function DashboardPage() {
  const supabase = await createClient();

  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();

  // Fetch all stats directly on server in parallel
  const [
    totalIssuesRes,
    resolvedIssuesRes,
    categoriesRes,
    severitiesRes,
    leaderboardRes,
    last7DaysRes,
    totalMembersRes,
    communityFixedRes,
    govEscalatedRes,
  ] = await Promise.all([
    supabase.from('issues').select('*', { count: 'exact', head: true }),
    supabase.from('issues').select('*', { count: 'exact', head: true }).eq('status', 'resolved'),
    supabase.from('issues').select('category'),
    supabase.from('issues').select('severity'),
    supabase.from('profiles').select('id, username, avatar_url, points, reports_count').order('points', { ascending: false }).limit(10),
    supabase.from('issues').select('*', { count: 'exact', head: true }).gte('created_at', sevenDaysAgo),
    supabase.from('profiles').select('*', { count: 'exact', head: true }),
    // Community-fixed: resolved issues with low or medium severity
    supabase.from('issues').select('*', { count: 'exact', head: true }).eq('status', 'resolved').in('severity', ['low', 'medium']),
    // Gov-escalated: open/in-progress issues with high or critical severity
    supabase.from('issues').select('*', { count: 'exact', head: true }).in('severity', ['high', 'critical']).neq('status', 'resolved'),
  ]);

  const totalIssues = totalIssuesRes.count || 0;
  const resolvedIssues = resolvedIssuesRes.count || 0;
  const activeThisWeek = last7DaysRes.count || 0;
  const totalMembers = totalMembersRes.count || 0;
  const leaderboard = leaderboardRes.data || [];
  const communityFixed = communityFixedRes.count || 0;
  const govEscalated = govEscalatedRes.count || 0;

  // Group Categories
  const categories: Record<string, number> = {};
  for (const row of categoriesRes.data || []) {
    categories[row.category] = (categories[row.category] || 0) + 1;
  }

  // Group Severities
  const severities: Record<string, number> = {};
  for (const row of severitiesRes.data || []) {
    severities[row.severity] = (severities[row.severity] || 0) + 1;
  }

  // Calculate percentages and max counts for bar charts
  const maxCategoryCount = Math.max(...Object.values(categories), 1);

  const getSeverityData = (sev: 'low' | 'medium' | 'high' | 'critical') => {
    const count = severities[sev] || 0;
    const percent = totalIssues > 0 ? ((count / totalIssues) * 100).toFixed(0) : '0';
    return { count, percent };
  };

  const lowData = getSeverityData('low');
  const mediumData = getSeverityData('medium');
  const highData = getSeverityData('high');
  const criticalData = getSeverityData('critical');

  const STAT_CARDS = [
    { icon: AlertTriangle, label: 'Total Issues', value: totalIssues, bg: 'bg-blue-50', color: 'text-brand' },
    { icon: CheckCircle2, label: 'Resolved Issues', value: resolvedIssues, bg: 'bg-emerald-50', color: 'text-emerald-600' },
    { icon: TrendingUp, label: 'Active This Week', value: activeThisWeek, bg: 'bg-purple-50', color: 'text-purple-600' },
    { icon: Users, label: 'Community Members', value: totalMembers, bg: 'bg-amber-50', color: 'text-amber-600' },
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-extrabold text-gray-900">Community Impact Dashboard</h1>
        <p className="text-gray-500 text-sm mt-1">
          Explore civic analytics, active issue categories, and community leaderboards.
        </p>
      </div>

      {/* Stats Cards */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {STAT_CARDS.map((stat) => (
          <div
            key={stat.label}
            className={`${stat.bg} rounded-2xl p-5 flex flex-col gap-3 shadow-sm`}
          >
            <div className="w-9 h-9 rounded-xl bg-white shadow-sm flex items-center justify-center shrink-0">
              <stat.icon className={`w-5 h-5 ${stat.color}`} aria-hidden="true" />
            </div>
            <div>
              <p className="text-2xl font-extrabold text-gray-900">{stat.value}</p>
              <p className="text-xs text-gray-500 font-semibold mt-0.5">{stat.label}</p>
            </div>
          </div>
        ))}
      </section>

      {/* Analytics Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mb-8">
        {/* Left: CSS Category Bar Chart */}
        <section className="lg:col-span-7 bg-white rounded-3xl border border-gray-100 shadow-sm p-6 flex flex-col gap-6">
          <div>
            <h2 className="text-base font-bold text-gray-900">Issues by Category</h2>
            <p className="text-xs text-gray-400 mt-0.5">Proportional distribution of reported concerns</p>
          </div>

          <div className="flex flex-col gap-4">
            {Object.keys(CATEGORY_LABELS).map((cat) => {
              const count = categories[cat] || 0;
              const percent = ((count / maxCategoryCount) * 100).toFixed(0);
              const label = CATEGORY_LABELS[cat as keyof typeof CATEGORY_LABELS] || cat;

              return (
                <div key={cat} className="flex items-center gap-4 text-sm">
                  <div className="w-28 sm:w-36 font-semibold text-gray-700 truncate">{label}</div>
                  <div className="flex-1 bg-slate-50 h-3 rounded-full overflow-hidden border border-slate-100/60">
                    <div
                      className="bg-brand h-full rounded-full transition-all duration-300"
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                  <div className="w-8 text-right font-extrabold text-gray-900">{count}</div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Right: Severity Cards Grid */}
        <section className="lg:col-span-5 bg-white rounded-3xl border border-gray-100 shadow-sm p-6 flex flex-col justify-between gap-6">
          <div>
            <h2 className="text-base font-bold text-gray-900">Severity Breakdown</h2>
            <p className="text-xs text-gray-400 mt-0.5">Prioritization breakdown of reported issues</p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            {/* Low */}
            <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-4 flex flex-col gap-1.5">
              <span className="text-emerald-800 font-bold text-[10px] uppercase tracking-wider">Low Severity</span>
              <div className="flex justify-between items-baseline">
                <span className="text-xl font-extrabold text-emerald-950">{lowData.count}</span>
                <span className="text-xs font-bold text-emerald-600">{lowData.percent}%</span>
              </div>
            </div>

            {/* Medium */}
            <div className="bg-amber-50 border border-amber-100 rounded-2xl p-4 flex flex-col gap-1.5">
              <span className="text-amber-800 font-bold text-[10px] uppercase tracking-wider">Medium Severity</span>
              <div className="flex justify-between items-baseline">
                <span className="text-xl font-extrabold text-amber-950">{mediumData.count}</span>
                <span className="text-xs font-bold text-amber-600">{mediumData.percent}%</span>
              </div>
            </div>

            {/* High */}
            <div className="bg-orange-50 border border-orange-100 rounded-2xl p-4 flex flex-col gap-1.5">
              <span className="text-orange-800 font-bold text-[10px] uppercase tracking-wider">High Severity</span>
              <div className="flex justify-between items-baseline">
                <span className="text-xl font-extrabold text-orange-950">{highData.count}</span>
                <span className="text-xs font-bold text-orange-600">{highData.percent}%</span>
              </div>
            </div>

            {/* Critical */}
            <div className="bg-purple-50 border border-purple-100 rounded-2xl p-4 flex flex-col gap-1.5">
              <span className="text-purple-800 font-bold text-[10px] uppercase tracking-wider">Critical Severity</span>
              <div className="flex justify-between items-baseline">
                <span className="text-xl font-extrabold text-purple-950">{criticalData.count}</span>
                <span className="text-xs font-bold text-purple-600">{criticalData.percent}%</span>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* ── Community vs Government Split Stats ── */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        {/* Community Fixed */}
        <div className="flex items-center gap-4 rounded-2xl border border-emerald-100 bg-emerald-50 px-5 py-4">
          <div className="w-12 h-12 rounded-2xl bg-emerald-500 flex items-center justify-center shadow-sm shrink-0">
            <Hammer className="w-6 h-6 text-white" aria-hidden="true" />
          </div>
          <div>
            <p className="text-2xl font-extrabold text-emerald-950">{communityFixed}</p>
            <p className="text-xs font-bold text-emerald-600 uppercase tracking-widest mt-0.5">Community Fixed</p>
            <p className="text-[10px] text-gray-500 mt-0.5">Low &amp; medium issues resolved by neighbors</p>
          </div>
        </div>

        {/* Gov Escalated */}
        <div className="flex items-center gap-4 rounded-2xl border border-amber-100 bg-amber-50 px-5 py-4">
          <div className="w-12 h-12 rounded-2xl bg-amber-500 flex items-center justify-center shadow-sm shrink-0">
            <Landmark className="w-6 h-6 text-white" aria-hidden="true" />
          </div>
          <div>
            <p className="text-2xl font-extrabold text-amber-950">{govEscalated}</p>
            <p className="text-xs font-bold text-amber-600 uppercase tracking-widest mt-0.5">Gov. Escalations</p>
            <p className="text-[10px] text-gray-500 mt-0.5">High/critical issues pressuring officials</p>
          </div>
        </div>

        {/* Active Members */}
        <div className="flex items-center gap-4 rounded-2xl border border-blue-100 bg-blue-50 px-5 py-4">
          <div className="w-12 h-12 rounded-2xl bg-brand flex items-center justify-center shadow-sm shrink-0">
            <Users className="w-6 h-6 text-white" aria-hidden="true" />
          </div>
          <div>
            <p className="text-2xl font-extrabold text-blue-950">{totalMembers}</p>
            <p className="text-xs font-bold text-blue-600 uppercase tracking-widest mt-0.5">Active Heroes</p>
            <p className="text-[10px] text-gray-500 mt-0.5">Community members making a difference</p>
          </div>
        </div>
      </section>

      {/* Leaderboard & Hero Impact Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">

        {/* Left: Top Contributors Leaderboard */}
        <section className="lg:col-span-8 bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden p-6">
          <div className="mb-4">
            <h2 className="text-base font-bold text-gray-900 flex items-center gap-2">
              <Trophy className="w-5 h-5 text-amber-500" />
              Top Contributors
            </h2>
            <p className="text-xs text-gray-400 mt-0.5">Our neighborhood heroes ranked by civic action points</p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-gray-100 text-xs text-gray-400 font-bold uppercase tracking-wider">
                  <th className="py-3 px-4">Rank</th>
                  <th className="py-3 px-4">User</th>
                  <th className="py-3 px-4 text-right">Reports</th>
                  <th className="py-3 px-4 text-right">Points</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50 text-sm">
                {leaderboard.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="text-center py-6 text-gray-400 text-xs">
                      No members registered yet.
                    </td>
                  </tr>
                ) : (
                  leaderboard.map((member, idx) => {
                    const rank = idx + 1;
                    
                    return (
                      <tr key={member.id} className="hover:bg-slate-50/50 transition">
                        <td className="py-3 px-4 font-bold text-gray-900">
                          {rank === 1 ? <Trophy className="w-4 h-4 text-amber-500" /> :
                           rank === 2 ? <Medal className="w-4 h-4 text-slate-400" /> :
                           rank === 3 ? <Medal className="w-4 h-4 text-amber-700" /> :
                           rank}
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2">
                            <div className="w-7 h-7 rounded-full bg-brand/10 text-brand flex items-center justify-center font-bold text-xs uppercase">
                              {member.username.slice(0, 2)}
                            </div>
                            <span className="font-semibold text-gray-700">{member.username}</span>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-right text-gray-600 font-medium">{member.reports_count}</td>
                        <td className="py-3 px-4 text-right font-extrabold text-gray-900">{member.points} pts</td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Right: Hero Impact Summary */}
        <section className="lg:col-span-4 bg-gradient-to-br from-brand to-blue-800 text-white rounded-3xl p-6 shadow-lg flex flex-col justify-between relative overflow-hidden">
          <div className="absolute -top-10 -right-10 w-36 h-36 rounded-full bg-white/5" />
          
          <div className="relative z-10 flex flex-col gap-3">
            <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <h2 className="text-lg font-extrabold">Civic Impact</h2>
            <p className="text-white/80 text-sm leading-relaxed">
              Community Hero empowers neighbors to take action. Thank you for reporting and tracking civic problems!
            </p>
          </div>

          <div className="border-t border-white/20 pt-6 mt-6 relative z-10">
            <p className="text-xs text-white/60 font-semibold uppercase tracking-wider mb-2">Our Reach</p>
            <p className="text-base sm:text-lg font-bold leading-snug">
              Citizens report, communities fix small issues, and when enough voices join together,
              we <span className="underline decoration-wavy decoration-amber-400 font-black">force government to act</span>.
              <br /><br />
              So far: <span className="underline decoration-wavy decoration-emerald-400 font-black">{communityFixed}</span> fixed by neighbors,{' '}
              <span className="underline decoration-wavy decoration-amber-400 font-black">{govEscalated}</span> escalated to officials.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
