import { CheckCircle2, XCircle, Loader2, Clock, GitPullRequest, GitMerge, CircleDot } from 'lucide-react';

type StatusStyle = {
  label: string;
  className: string;
  icon: React.ElementType;
  spin?: boolean;
};

const STATUS_MAP: Record<string, StatusStyle> = {
  SUCCESS: { label: 'Success', className: 'bg-emerald-50 text-emerald-700 border-emerald-200', icon: CheckCircle2 },
  FAILED: { label: 'Failed', className: 'bg-rose-50 text-rose-700 border-rose-200', icon: XCircle },
  IN_PROGRESS: { label: 'In progress', className: 'bg-blue-50 text-blue-700 border-blue-200', icon: Loader2, spin: true },
  BUILDING: { label: 'Building', className: 'bg-blue-50 text-blue-700 border-blue-200', icon: Loader2, spin: true },
  queued: { label: 'Queued', className: 'bg-slate-50 text-slate-600 border-slate-200', icon: Clock },
  in_progress: { label: 'In progress', className: 'bg-blue-50 text-blue-700 border-blue-200', icon: Loader2, spin: true },
  completed: { label: 'Completed', className: 'bg-emerald-50 text-emerald-700 border-emerald-200', icon: CheckCircle2 },
  OPEN: { label: 'Open', className: 'bg-blue-50 text-blue-700 border-blue-200', icon: CircleDot },
  MERGED: { label: 'Merged', className: 'bg-violet-50 text-violet-700 border-violet-200', icon: GitMerge },
  CLOSED: { label: 'Closed', className: 'bg-slate-50 text-slate-500 border-slate-200', icon: GitPullRequest },
  PENDING: { label: 'Pending sync', className: 'bg-amber-50 text-amber-700 border-amber-200', icon: Clock },
  SYNCING: { label: 'Syncing…', className: 'bg-blue-50 text-blue-700 border-blue-200', icon: Loader2, spin: true },
  SYNCED: { label: 'Synced', className: 'bg-emerald-50 text-emerald-700 border-emerald-200', icon: CheckCircle2 },
};

export default function StatusBadge({ status }: { status: string }) {
  const style = STATUS_MAP[status] || {
    label: status,
    className: 'bg-slate-50 text-slate-500 border-slate-200',
    icon: Clock,
  };
  const Icon = style.icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-1 rounded-md border ${style.className}`}
    >
      <Icon className={`w-3 h-3 ${style.spin ? 'animate-spin' : ''}`} />
      {style.label}
    </span>
  );
}
