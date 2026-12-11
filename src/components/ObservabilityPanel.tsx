'use client';

import { useEffect, useState } from 'react';
import { AreaChart, Area, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Activity, AlertCircle, Gauge, ExternalLink, RefreshCw } from 'lucide-react';

interface MetricsSummary {
  ok: boolean;
  error?: string;
  windowMinutes: number;
  requestCount: number;
  errorCount: number;
  errorRatePct: number | null;
  avgLatencyMs: number | null;
  p99LatencyMs: number | null;
  series: Array<{ timestamp: number; avgLatencyMs: number; requestCount: number; errorCount: number }>;
  tracesExplorerUrl?: string;
}

export default function ObservabilityPanel({ repositoryId }: { repositoryId: string }) {
  const [data, setData] = useState<MetricsSummary | null>(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/repositories/${repositoryId}/telemetry`);
      const json = await res.json();
      setData(json);
    } catch {
      setData({ ok: false, error: 'Request failed', windowMinutes: 60, requestCount: 0, errorCount: 0, errorRatePct: null, avgLatencyMs: null, p99LatencyMs: null, series: [] });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [repositoryId]);

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
            <Activity className="w-4 h-4 text-blue-600" />
            Live telemetry (SigNoz)
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            Last {data?.windowMinutes ?? 60} minutes of traces for this service
          </p>
        </div>
        <button
          onClick={load}
          className="flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-blue-600 transition"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {loading && !data ? (
        <div className="h-40 flex items-center justify-center text-xs text-slate-400">Loading telemetry…</div>
      ) : !data?.ok ? (
        <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/60 p-6 text-center">
          <AlertCircle className="w-4 h-4 text-slate-300 mx-auto mb-2" />
          <p className="text-xs text-slate-500">SigNoz telemetry isn&apos;t reachable right now.</p>
          {data?.error && <p className="text-[11px] text-slate-400 mt-1">{data.error}</p>}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-3 gap-4 mb-4">
            <Stat label="Requests" value={String(data.requestCount)} />
            <Stat
              label="Error rate"
              value={data.errorRatePct !== null ? `${data.errorRatePct}%` : '—'}
              tone={data.errorRatePct !== null && data.errorRatePct > 5 ? 'rose' : 'default'}
            />
            <Stat
              label="Avg / p99 latency"
              value={
                data.avgLatencyMs !== null
                  ? `${data.avgLatencyMs}ms / ${data.p99LatencyMs}ms`
                  : '—'
              }
              icon={<Gauge className="w-3 h-3" />}
            />
          </div>

          {data.series.length > 0 ? (
            <div className="h-32">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data.series}>
                  <defs>
                    <linearGradient id="latencyFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#2563eb" stopOpacity={0.3} />
                      <stop offset="100%" stopColor="#2563eb" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="timestamp" hide />
                  <YAxis hide />
                  <Tooltip
                    labelFormatter={(v) => new Date(Number(v)).toLocaleTimeString()}
                    formatter={(value: number, name: string) => [value, name === 'avgLatencyMs' ? 'Avg latency (ms)' : name]}
                  />
                  <Area type="monotone" dataKey="avgLatencyMs" stroke="#2563eb" fill="url(#latencyFill)" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="text-xs text-slate-400 text-center py-6">No spans in this window yet.</p>
          )}

          {data.tracesExplorerUrl && (
            <a
              href={data.tracesExplorerUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 hover:text-blue-800"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Open traces explorer in SigNoz
            </a>
          )}
        </>
      )}
    </div>
  );
}

function Stat({
  label,
  value,
  tone = 'default',
  icon,
}: {
  label: string;
  value: string;
  tone?: 'default' | 'rose';
  icon?: React.ReactNode;
}) {
  return (
    <div>
      <p className="text-xs text-slate-500 flex items-center gap-1">
        {icon}
        {label}
      </p>
      <p className={`text-lg font-display mt-1 tabular-nums ${tone === 'rose' ? 'text-rose-600' : 'text-slate-900'}`}>
        {value}
      </p>
    </div>
  );
}
