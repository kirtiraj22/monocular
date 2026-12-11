export interface SigNozLogRecord {
  timestamp: string;
  severity: string;
  body: string;
  attributes: Record<string, unknown>;
}

export interface FetchLogsParams {
  /** OTel service.name to scope the query to, e.g. "monocular-app" */
  serviceName?: string;
  startMs: number;
  endMs: number;
  severity?: 'error' | 'warn' | 'info' | 'all';
  limit?: number;
  /** Extra ClickHouse-ish filter expression ANDed onto the query */
  extraFilter?: string;
}

export interface FetchLogsResult {
  records: SigNozLogRecord[];
  queryUrl: string;
  filterExpression: string;
  ok: boolean;
  error?: string;
  raw?: unknown;
}

export interface SigNozSpanRecord {
  traceId: string;
  spanId: string;
  name: string;
  serviceName: string;
  durationMs: number;
  statusCode: string; // Ok, Error, Unset
  timestamp: string;
}

export interface FetchTracesParams {
  serviceName?: string;
  startMs: number;
  endMs: number;
  errorOnly?: boolean;
  limit?: number;
}

export interface FetchTracesResult {
  spans: SigNozSpanRecord[];
  ok: boolean;
  error?: string;
  filterExpression: string;
}

export interface SigNozMetricsSummary {
  ok: boolean;
  error?: string;
  windowMinutes: number;
  requestCount: number;
  errorCount: number;
  errorRatePct: number | null;
  avgLatencyMs: number | null;
  p99LatencyMs: number | null;
  series: Array<{ timestamp: number; avgLatencyMs: number; requestCount: number; errorCount: number }>;
}

function signozBaseUrl(): string {
  return (process.env.SIGNOZ_API_URL || 'http://localhost:8080').replace(/\/$/, '');
}

function signozHeaders(): Record<string, string> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  const apiKey = process.env.SIGNOZ_API_KEY?.trim();
  if (apiKey && apiKey !== '' && apiKey !== 'null' && apiKey !== 'undefined') {
    headers['SIGNOZ-API-KEY'] = apiKey;
  }
  return headers;
}

async function postQueryRange(body: unknown, timeoutMs = 8000): Promise<{ ok: boolean; json?: unknown; error?: string }> {
  const endpoint = `${signozBaseUrl()}/api/v5/query_range`;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: signozHeaders(),
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    if (!res.ok) {
      const text = await res.text().catch(() => '');
      return { ok: false, error: `SigNoz responded ${res.status}: ${text.slice(0, 300)}` };
    }
    return { ok: true, json: await res.json() };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Unknown error querying SigNoz' };
  } finally {
    clearTimeout(timeout);
  }
}

function parseLogRows(json: unknown): SigNozLogRecord[] {
  const data = (json as { data?: { result?: unknown[] } })?.data;
  const result = data?.result?.[0] as { list?: unknown[]; rows?: unknown[] } | undefined;
  const rows = result?.list ?? result?.rows ?? [];
  if (!Array.isArray(rows)) return [];

  return rows.map((row) => {
    const r = row as {
      timestamp?: string;
      data?: {
        timestamp?: string;
        severity_text?: string;
        severity?: string;
        body?: string;
        message?: string;
        attributes?: Record<string, unknown>;
      };
    };
    const d = r.data || {};
    return {
      timestamp: r.timestamp || d.timestamp || '',
      severity: d.severity_text || d.severity || 'unknown',
      body: d.body || d.message || JSON.stringify(d).slice(0, 500),
      attributes: d.attributes || {},
    };
  });
}

export async function fetchSigNozLogs(params: FetchLogsParams): Promise<FetchLogsResult> {
  const { serviceName, startMs, endMs, severity = 'error', limit = 50, extraFilter } = params;

  const clauses: string[] = [];
  if (serviceName) clauses.push(`service.name = '${serviceName}'`);
  if (severity !== 'all') clauses.push(`severity_text = '${severity}'`);
  if (extraFilter) clauses.push(extraFilter);
  const filterExpression = clauses.join(' AND ');

  const body = {
    start: startMs,
    end: endMs,
    requestType: 'raw',
    compositeQuery: {
      queries: [
        {
          type: 'builder_query',
          spec: {
            name: 'A',
            signal: 'logs',
            ...(filterExpression ? { filter: { expression: filterExpression } } : {}),
            order: [
              { key: { name: 'timestamp' }, direction: 'desc' },
              { key: { name: 'id' }, direction: 'desc' },
            ],
            offset: 0,
            limit,
          },
        },
      ],
    },
  };

  const { ok, json, error } = await postQueryRange(body);
  const endpoint = `${signozBaseUrl()}/api/v5/query_range`;

  if (!ok) {
    return { records: [], queryUrl: endpoint, filterExpression, ok: false, error };
  }

  return { records: parseLogRows(json), queryUrl: endpoint, filterExpression, ok: true, raw: json };
}

function parseSpanRows(json: unknown): SigNozSpanRecord[] {
  const data = (json as { data?: { result?: unknown[] } })?.data;
  const result = data?.result?.[0] as { list?: unknown[]; rows?: unknown[] } | undefined;
  const rows = result?.list ?? result?.rows ?? [];
  if (!Array.isArray(rows)) return [];

  return rows.map((row) => {
    const r = row as {
      timestamp?: string;
      data?: {
        trace_id?: string;
        span_id?: string;
        name?: string;
        'service.name'?: string;
        serviceName?: string;
        duration_nano?: number;
        durationNano?: number;
        status_code?: string;
        statusCode?: string;
      };
    };
    const d = r.data || {};
    const durationNano = d.duration_nano ?? d.durationNano ?? 0;
    return {
      traceId: d.trace_id || '',
      spanId: d.span_id || '',
      name: d.name || 'span',
      serviceName: d['service.name'] || d.serviceName || 'unknown',
      durationMs: Math.round((durationNano / 1_000_000) * 100) / 100,
      statusCode: d.status_code || d.statusCode || 'Unset',
      timestamp: r.timestamp || '',
    };
  });
}

export async function fetchSigNozTraces(params: FetchTracesParams): Promise<FetchTracesResult> {
  const { serviceName, startMs, endMs, errorOnly = false, limit = 25 } = params;

  const clauses: string[] = [];
  if (serviceName) clauses.push(`service.name = '${serviceName}'`);
  if (errorOnly) clauses.push(`status_code = 'Error'`);
  const filterExpression = clauses.join(' AND ');

  const body = {
    start: startMs,
    end: endMs,
    requestType: 'raw',
    compositeQuery: {
      queries: [
        {
          type: 'builder_query',
          spec: {
            name: 'A',
            signal: 'traces',
            ...(filterExpression ? { filter: { expression: filterExpression } } : {}),
            order: [{ key: { name: 'timestamp' }, direction: 'desc' }],
            offset: 0,
            limit,
          },
        },
      ],
    },
  };

  const { ok, json, error } = await postQueryRange(body);
  if (!ok) {
    return { spans: [], ok: false, error, filterExpression };
  }
  return { spans: parseSpanRows(json), ok: true, filterExpression };
}

/**
 * Aggregate request count / error count / avg+p99 latency over a window,
 * bucketed for a small sparkline. Powers the repository observability
 * panels. Degrades gracefully (ok: false) if SigNoz isn't reachable so the
 * dashboard can show "telemetry unavailable" instead of fake numbers.
 */
export async function fetchSigNozMetricsSummary(params: {
  serviceName?: string;
  windowMinutes?: number;
}): Promise<SigNozMetricsSummary> {
  const windowMinutes = params.windowMinutes ?? 60;
  const endMs = Date.now();
  const startMs = endMs - windowMinutes * 60 * 1000;

  // Deliberately reuses fetchSigNozTraces (a query shape we've verified
  // parses real SigNoz raw-span responses) instead of the aggregated
  // metrics endpoint, whose response shape differs across SigNoz versions.
  // We pull up to 300 recent spans for the service and aggregate client
  // side into request count / error rate / avg+p99 latency and a bucketed
  // sparkline — real numbers derived from real spans, not a placeholder.
  const result = await fetchSigNozTraces({
    serviceName: params.serviceName,
    startMs,
    endMs,
    limit: 300,
  });

  if (!result.ok) {
    return {
      ok: false,
      error: result.error,
      windowMinutes,
      requestCount: 0,
      errorCount: 0,
      errorRatePct: null,
      avgLatencyMs: null,
      p99LatencyMs: null,
      series: [],
    };
  }

  const spans = result.spans;
  const requestCount = spans.length;
  const errorCount = spans.filter((s) => s.statusCode === 'Error' || s.statusCode === 'STATUS_CODE_ERROR').length;
  const durations = spans.map((s) => s.durationMs).sort((a, b) => a - b);

  const avgLatencyMs =
    durations.length > 0 ? Math.round((durations.reduce((a, b) => a + b, 0) / durations.length) * 100) / 100 : null;
  const p99LatencyMs =
    durations.length > 0 ? durations[Math.min(durations.length - 1, Math.floor(durations.length * 0.99))] : null;

  // Bucket into up to 12 time buckets for a sparkline.
  const bucketCount = 12;
  const bucketMs = Math.max(1, Math.floor((endMs - startMs) / bucketCount));
  const buckets = new Map<number, { total: number; count: number; errors: number }>();
  for (const span of spans) {
    const t = new Date(span.timestamp).getTime();
    if (!Number.isFinite(t)) continue;
    const bucketStart = startMs + Math.floor((t - startMs) / bucketMs) * bucketMs;
    const bucket = buckets.get(bucketStart) ?? { total: 0, count: 0, errors: 0 };
    bucket.total += span.durationMs;
    bucket.count += 1;
    if (span.statusCode === 'Error' || span.statusCode === 'STATUS_CODE_ERROR') bucket.errors += 1;
    buckets.set(bucketStart, bucket);
  }

  const series = Array.from(buckets.entries())
    .sort(([a], [b]) => a - b)
    .map(([timestamp, b]) => ({
      timestamp,
      avgLatencyMs: b.count > 0 ? Math.round((b.total / b.count) * 100) / 100 : 0,
      requestCount: b.count,
      errorCount: b.errors,
    }));

  return {
    ok: true,
    windowMinutes,
    requestCount,
    errorCount,
    errorRatePct: requestCount > 0 ? Math.round((errorCount / requestCount) * 1000) / 10 : null,
    avgLatencyMs,
    p99LatencyMs,
    series,
  };
}

export function buildSigNozTraceUrl(traceId: string): string {
  return `${signozBaseUrl()}/trace/${traceId}`;
}

export function buildSigNozLogsExplorerUrl(startMs: number, endMs: number): string {
  return `${signozBaseUrl()}/logs/logs-explorer?startTime=${startMs}&endTime=${endMs}`;
}

export function buildSigNozTracesExplorerUrl(startMs: number, endMs: number): string {
  return `${signozBaseUrl()}/traces-explorer?startTime=${startMs}&endTime=${endMs}`;
}

export function buildSigNozServicesUrl(): string {
  return `${signozBaseUrl()}/services`;
}
