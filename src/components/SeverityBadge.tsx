import type { Severity } from '@/types';

interface SeverityBadgeProps {
  severity: Severity;
  className?: string;
}

const SEVERITY_CONFIG: Record<
  Severity,
  { label: string; className: string; emoji: string }
> = {
  low: {
    label: 'Low',
    className: 'bg-gray-100 text-gray-600 border-gray-200',
    emoji: '🟢',
  },
  medium: {
    label: 'Medium',
    className: 'bg-yellow-100 text-yellow-700 border-yellow-200',
    emoji: '🟡',
  },
  high: {
    label: 'High',
    className: 'bg-orange-100 text-orange-700 border-orange-200',
    emoji: '🟠',
  },
  critical: {
    label: 'Critical',
    className: 'bg-red-100 text-red-700 border-red-200',
    emoji: '🔴',
  },
};

export function SeverityBadge({ severity, className = '' }: SeverityBadgeProps) {
  const config = SEVERITY_CONFIG[severity];

  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold border ${config.className} ${className}`}
    >
      <span aria-hidden="true">{config.emoji}</span>
      {config.label}
    </span>
  );
}
