import { ShieldCheck, ShieldAlert, GitPullRequest, Timer } from 'lucide-react';
import type { RepositoryHealth } from '@/services/repository';
import StatusBadge from '@/components/StatusBadge';

function healthTone(health: RepositoryHealth): { label: string; tone: string; Icon: React.ElementType } {
  if (health.successRate === null) {
    return { label: 'No data yet', tone: 'text-slate-400 bg-slate-50 border-slate-200', Icon: Timer };
  }
  if (health.successRate >= 90) {
    return { label: 'Healthy', tone: 'text-emerald-700 bg-emerald-50 border-emerald-200', Icon: ShieldCheck };
  }
  if (health.successRate >= 60) {
    return { label: 'Degraded', tone: 'text-amber-700 bg-amber-50 border-amber-200', Icon: ShieldAlert };
  }
  return { label: 'At risk', tone: 'text-rose-700 bg-rose-50 border-rose-200', Icon: ShieldAlert };
}

export default function RepositoryHealthPanel({ health }: { health: RepositoryHealth }) {
  const { label, tone, Icon } = healthTone(health);

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
      <div className="flex items-center justify-between mb-5">
        <h3 className="text-sm font-semibold text-slate-900">Release health</h3>
        <span className={`inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-md border ${tone}`}>
          <Icon className="w-3.5 h-3.5" />
          {label}
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Metric
          label="Success rate"
          value={health.successRate !== null ? `${health.successRate}%` : '—'}
          sub={`${health.successCount}/${health.successCount + health.failedCount} recent`}
        />
        <Metric label="Failed deployments" value={String(health.failedCount)} sub="last 25 tracked" />
        <Metric
          label="Avg deploy time"
          value={health.avgDeployMinutes !== null ? `${health.avgDeployMinutes.toFixed(1)}m` : '—'}
          sub="workflow duration"
        />
        <div>
          <p className="text-xs text-slate-500 flex items-center gap-1.5">
            <GitPullRequest className="w-3.5 h-3.5" /> Open PRs
          </p>
          <p className="text-xl font-display text-slate-900 mt-1 tabular-nums">{health.openPullRequests}</p>
        </div>
      </div>

      {health.lastDeploymentStatus && (
        <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
          <span>
            Last deployment {health.lastDeploymentAt ? new Date(health.lastDeploymentAt).toLocaleString() : ''}
          </span>
          <StatusBadge status={health.lastDeploymentStatus} />
        </div>
      )}
    </div>
  );
}

function Metric({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div>
      <p className="text-xs text-slate-500">{label}</p>
      <p className="text-xl font-display text-slate-900 mt-1 tabular-nums">{value}</p>
      <p className="text-[11px] text-slate-400 mt-0.5">{sub}</p>
    </div>
  );
}
