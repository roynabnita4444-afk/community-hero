'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { ShieldCheck, Eye, RefreshCw, Filter, CheckCircle2, AlertTriangle, Play } from 'lucide-react';
import { StatusBadge } from './StatusBadge';
import { SeverityBadge } from './SeverityBadge';
import type { IssueWithProfile, IssueStatus, Severity } from '@/types';
import { CATEGORY_LABELS } from '@/lib/validations';

interface AdminDashboardProps {
  initialIssues: IssueWithProfile[];
}

export default function AdminDashboard({ initialIssues }: AdminDashboardProps) {
  const router = useRouter();
  const [issues, setIssues] = useState<IssueWithProfile[]>(initialIssues);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isUpdating, setIsUpdating] = useState(false);

  // Filters State
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [severityFilter, setSeverityFilter] = useState<string>('all');

  // Filter Issues
  const filteredIssues = issues.filter((issue) => {
    if (statusFilter !== 'all' && issue.status !== statusFilter) return false;
    if (categoryFilter !== 'all' && issue.category !== categoryFilter) return false;
    if (severityFilter !== 'all' && issue.severity !== severityFilter) return false;
    return true;
  });

  // Selection Handling
  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedIds(filteredIssues.map((issue) => issue.id));
    } else {
      setSelectedIds([]);
    }
  };

  const handleSelectOne = (id: string, checked: boolean) => {
    if (checked) {
      setSelectedIds((prev) => [...prev, id]);
    } else {
      setSelectedIds((prev) => prev.filter((item) => item !== id));
    }
  };

  // Bulk Status Update
  const handleBulkStatusUpdate = async (newStatus: IssueStatus) => {
    if (selectedIds.length === 0) {
      toast.error('No issues selected');
      return;
    }

    setIsUpdating(true);
    const toastId = toast.loading(`Updating ${selectedIds.length} issues...`);

    try {
      const res = await fetch('/api/admin/issue', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ids: selectedIds,
          status: newStatus,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to update issues');
      }

      toast.success(`Successfully updated ${selectedIds.length} issues!`, { id: toastId });
      
      // Update local state
      setIssues((prev) =>
        prev.map((issue) =>
          selectedIds.includes(issue.id) ? { ...issue, status: newStatus } : issue
        )
      );
      setSelectedIds([]);
      router.refresh();
    } catch (err: any) {
      toast.error(err.message || 'An error occurred', { id: toastId });
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Filters & Actions Bar */}
      <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Filters */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5 text-xs font-bold text-gray-400 uppercase tracking-wider">
            <Filter className="w-3.5 h-3.5" />
            Filters
          </div>

          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-1.5 rounded-xl border border-gray-200 text-xs font-bold text-gray-700 bg-gray-50 focus:outline-none focus:ring-2 focus:ring-brand focus:border-transparent"
          >
            <option value="all">All Statuses</option>
            <option value="open">Open</option>
            <option value="in_progress">In Progress</option>
            <option value="resolved">Resolved</option>
          </select>

          {/* Category Filter */}
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-1.5 rounded-xl border border-gray-200 text-xs font-bold text-gray-700 bg-gray-50 focus:outline-none focus:ring-2 focus:ring-brand focus:border-transparent"
          >
            <option value="all">All Categories</option>
            {Object.entries(CATEGORY_LABELS).map(([key, value]) => (
              <option key={key} value={key}>
                {value}
              </option>
            ))}
          </select>

          {/* Severity Filter */}
          <select
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
            className="px-3 py-1.5 rounded-xl border border-gray-200 text-xs font-bold text-gray-700 bg-gray-50 focus:outline-none focus:ring-2 focus:ring-brand focus:border-transparent"
          >
            <option value="all">All Severities</option>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="critical">Critical</option>
          </select>
        </div>

        {/* Bulk Actions */}
        {selectedIds.length > 0 && (
          <div className="flex items-center gap-3 bg-brand/5 border border-brand/20 px-4 py-2 rounded-2xl animate-fade-in">
            <span className="text-xs font-bold text-brand">
              {selectedIds.length} selected
            </span>
            <div className="flex gap-2">
              <button
                onClick={() => handleBulkStatusUpdate('in_progress')}
                disabled={isUpdating}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow-sm transition-colors"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                In Progress
              </button>
              <button
                onClick={() => handleBulkStatusUpdate('resolved')}
                disabled={isUpdating}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow-sm transition-colors"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                Mark Resolved
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Issues Table */}
      <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-gray-150 bg-slate-50 text-xs text-gray-400 font-bold uppercase tracking-wider">
                <th className="py-4 px-6 w-12 text-center">
                  <input
                    type="checkbox"
                    checked={
                      filteredIssues.length > 0 &&
                      selectedIds.length === filteredIssues.length
                    }
                    onChange={handleSelectAll}
                    className="rounded text-brand focus:ring-brand w-4 h-4"
                  />
                </th>
                <th className="py-4 px-4 w-20">Photo</th>
                <th className="py-4 px-4">Title &amp; Address</th>
                <th className="py-4 px-4">Category</th>
                <th className="py-4 px-4">Severity</th>
                <th className="py-4 px-4">Reporter</th>
                <th className="py-4 px-4">Date</th>
                <th className="py-4 px-4">Status</th>
                <th className="py-4 px-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-sm">
              {filteredIssues.length === 0 ? (
                <tr>
                  <td colSpan={9} className="text-center py-12 text-gray-400 font-medium">
                    No issues found matching selected filter criteria.
                  </td>
                </tr>
              ) : (
                filteredIssues.map((issue) => {
                  const reporter = (issue.profiles as any)?.username || 'Anonymous';
                  const dateStr = new Date(issue.created_at).toLocaleDateString(undefined, {
                    dateStyle: 'medium',
                  });

                  return (
                    <tr
                      key={issue.id}
                      className={`hover:bg-slate-50/50 transition-colors ${
                        selectedIds.includes(issue.id) ? 'bg-brand/5' : ''
                      }`}
                    >
                      {/* Checkbox */}
                      <td className="py-4 px-6 text-center">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(issue.id)}
                          onChange={(e) => handleSelectOne(issue.id, e.target.checked)}
                          className="rounded text-brand focus:ring-brand w-4 h-4"
                        />
                      </td>

                      {/* Photo Thumbnail */}
                      <td className="py-4 px-4">
                        {issue.image_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={issue.image_url}
                            alt=""
                            className="w-12 h-12 rounded-xl object-cover border border-gray-150"
                          />
                        ) : (
                          <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center text-xs text-gray-400 border border-gray-150">
                            📷
                          </div>
                        )}
                      </td>

                      {/* Title & Address */}
                      <td className="py-4 px-4 max-w-xs">
                        <Link
                          href={`/admin/issue/${issue.id}`}
                          className="font-bold text-gray-900 hover:text-brand hover:underline transition truncate block"
                          title={issue.title}
                        >
                          {issue.title || 'Untitled Issue'}
                        </Link>
                        {issue.address && (
                          <span className="text-xs text-gray-400 block truncate mt-0.5" title={issue.address}>
                            {issue.address}
                          </span>
                        )}
                      </td>

                      {/* Category */}
                      <td className="py-4 px-4">
                        <span className="inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                          {CATEGORY_LABELS[issue.category as keyof typeof CATEGORY_LABELS] || issue.category}
                        </span>
                      </td>

                      {/* Severity */}
                      <td className="py-4 px-4">
                        <SeverityBadge severity={issue.severity} />
                      </td>

                      {/* Reporter */}
                      <td className="py-4 px-4 text-gray-600 font-medium">{reporter}</td>

                      {/* Date */}
                      <td className="py-4 px-4 text-gray-500 text-xs font-semibold" suppressHydrationWarning>{dateStr}</td>

                      {/* Status */}
                      <td className="py-4 px-4">
                        <StatusBadge status={issue.status} />
                      </td>

                      {/* Actions */}
                      <td className="py-4 px-6 text-right">
                        <Link
                          href={`/admin/issue/${issue.id}`}
                          className="inline-flex items-center gap-1 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-gray-700 font-bold text-xs rounded-xl transition"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Manage
                        </Link>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
