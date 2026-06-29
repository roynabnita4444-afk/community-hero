import type { Metadata } from 'next';
import { Map, AlertTriangle } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import IssueMap from '@/components/IssueMap';
import { CATEGORY_LABELS } from '@/lib/validations';

export const metadata: Metadata = {
  title: 'Issue Map — Community Hero',
  description: 'View all reported civic issues on an interactive map.',
};

export const revalidate = 0; // Disable caching so it's always fresh

export default async function MapPage() {
  const supabase = await createClient();

  // Fetch issues directly on the server
  const { data: issues, error } = await supabase
    .from('issues')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(100);

  if (error) {
    console.error('[MapPage fetch error]', error);
  }

  const issueList = issues ?? [];

  // Calculate stats
  const totalCount = issueList.length;
  
  const categoryCounts = issueList.reduce((acc: Record<string, number>, issue) => {
    acc[issue.category] = (acc[issue.category] || 0) + 1;
    return acc;
  }, {});

  const severityCounts = issueList.reduce((acc: Record<string, number>, issue) => {
    acc[issue.severity] = (acc[issue.severity] || 0) + 1;
    return acc;
  }, {});

  return (
    <div className="flex flex-col min-h-[calc(100vh-4rem)] bg-gray-50">
      {/* Toolbar / Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-4 sm:px-6 py-4 bg-white border-b border-gray-100 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-brand/10 flex items-center justify-center">
            <Map className="w-4.5 h-4.5 text-brand" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-gray-900">Interactive Map</h1>
            <p className="text-xs text-gray-500">Visualizing civic issues in real time</p>
          </div>
        </div>

        {/* Issue summary text */}
        <div className="text-sm font-semibold text-gray-700">
          {totalCount} {totalCount === 1 ? 'issue' : 'issues'} found on map
        </div>
      </div>

      {/* Map Container */}
      <div className="flex-1 px-0 py-4 sm:p-6 flex flex-col gap-6 max-w-7xl mx-auto w-full">
        {/* Map view */}
        <IssueMap issues={issueList} height="h-[400px] sm:h-[550px]" />

        {/* Map Legend & Summary */}
        <div className="bg-white rounded-none sm:rounded-3xl border-y sm:border border-gray-150 sm:border-gray-100 shadow-sm p-6 flex flex-col gap-6">
          {/* Severity Legend */}
          <div>
            <h2 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">Severity Legend</h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="flex items-center gap-2">
                <span className="w-3.5 h-3.5 rounded-full bg-emerald-500 border-2 border-white shadow-sm shrink-0" />
                <span className="text-sm font-semibold text-gray-700">Low ({severityCounts.low || 0})</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3.5 h-3.5 rounded-full bg-amber-500 border-2 border-white shadow-sm shrink-0" />
                <span className="text-sm font-semibold text-gray-700">Medium ({severityCounts.medium || 0})</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3.5 h-3.5 rounded-full bg-red-500 border-2 border-white shadow-sm shrink-0" />
                <span className="text-sm font-semibold text-gray-700">High ({severityCounts.high || 0})</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3.5 h-3.5 rounded-full bg-purple-600 border-2 border-white shadow-sm shrink-0" />
                <span className="text-sm font-semibold text-gray-700">Critical ({severityCounts.critical || 0})</span>
              </div>
            </div>
          </div>

          {/* Category Breakdown pills */}
          <div className="border-t border-gray-100 pt-5">
            <h2 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">Category Breakdown</h2>
            {totalCount === 0 ? (
              <p className="text-xs text-gray-400">No issues to display categories for.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {Object.entries(categoryCounts).map(([category, count]) => {
                  const label = CATEGORY_LABELS[category as keyof typeof CATEGORY_LABELS] || category;
                  return (
                    <span
                      key={category}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gray-50 border border-gray-150 text-xs font-bold text-gray-700"
                    >
                      {label}
                      <span className="px-1.5 py-0.5 rounded-md bg-gray-200 text-gray-800 text-[10px] font-extrabold leading-none">
                        {count}
                      </span>
                    </span>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
