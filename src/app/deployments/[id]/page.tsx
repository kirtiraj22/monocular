import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { AIDiagnosisCard } from '@/components/AIDiagnosisCard';
import { buildSigNozTraceUrl, buildSigNozLogsExplorerUrl, buildSigNozTracesExplorerUrl } from '@/lib/signoz-client';
import Navbar from '@/components/Navbar';
import StatusBadge from '@/components/StatusBadge';
import {
  ArrowLeft,
  GitCommit,
  GitBranch,
  GitPullRequest,
  ExternalLink,
  Rocket,
  Workflow,
  ScrollText,
  Activity,
} from 'lucide-react';

export default async function DeploymentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const deployment = await prisma.deployment.findUnique({
    where: { id },
    include: { aiReport: true, repository: true, commit: true, workflowRuns: { orderBy: { startedAt: 'desc' } } },
  });

  if (!deployment) {
    return (
      <div className="min-h-screen app-shell-bg flex flex-col">
        <Navbar />
        <div className="flex-1 flex items-center justify-center">
          <p className="text-slate-400 text-sm">Deployment not found</p>
        </div>
      </div>
    );
  }

  // Find the pull request this deployment shipped, if any — matched by
  // head commit sha, which is the real signal, not a guess.
  const relatedPullRequest = deployment.commit
    ? await prisma.pullRequest.findFirst({
        where: { repositoryId: deployment.repositoryId, headSha: deployment.commit.sha },
        orderBy: { updatedAt: 'desc' },
      })
    : null;

  const serializedReport = deployment.aiReport
    ? {
        summary: deployment.aiReport.summary,
        rootCause: deployment.aiReport.rootCause,
        recommendation: deployment.aiReport.recommendation,
        traceId: deployment.aiReport.traceId,
        model: deployment.aiReport.model,
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        toolCalls: (deployment.aiReport.toolCalls as any) ?? [],
        createdAt: deployment.aiReport.createdAt.toISOString(),
        // BUG FIX: this previously called buildSigNozTraceUrl(deployment.id)
        // — a Monocular deployment id, not a SigNoz trace id, so the link
        // never resolved to anything real. Only build a trace link when we
        // actually have a trace id from the agent run.
        signozTraceUrl: deployment.aiReport.traceId ? buildSigNozTraceUrl(deployment.aiReport.traceId) : null,
      }
    : null;

  const windowStartMs = deployment.startedAt.getTime() - 2 * 60 * 1000;
  const windowEndMs = (deployment.finishedAt ?? new Date()).getTime() + 2 * 60 * 1000;

  return (
    <div className="min-h-screen app-shell-bg flex flex-col">
      <div className="hero-band pb-16">
        <Navbar variant="transparent" />

        <div className="relative max-w-4xl mx-auto px-6 pt-8 sm:pt-10">
          <Link
            href={`/repositories/${deployment.repository.id}`}
            className="inline-flex items-center gap-2 text-xs text-white/75 hover:text-white transition mb-5"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            {deployment.repository.owner}/{deployment.repository.name}
          </Link>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="flex items-center justify-center w-10 h-10 rounded-xl bg-white/15 text-white border border-white/20 backdrop-blur-md">
                <Rocket className="w-[18px] h-[18px]" />
              </span>
              <div>
                <h1 className="text-xl sm:text-2xl font-display text-white">
                  Deployment on <span className="text-blue-100">{deployment.branch}</span>
                </h1>
                <div className="flex items-center gap-3 text-xs text-blue-50/80 mt-1 flex-wrap">
                  {deployment.commit && (
                    <span className="flex items-center gap-1.5 font-mono">
                      <GitCommit className="w-3.5 h-3.5" />
                      {deployment.commit.sha.substring(0, 7)}
                    </span>
                  )}
                  <span>{new Date(deployment.startedAt).toLocaleString()}</span>
                </div>
              </div>
            </div>
            <StatusBadge status={deployment.status} />
          </div>
        </div>
      </div>

      <main className="flex-1 max-w-4xl w-full mx-auto px-6 -mt-8 relative z-10 pb-16 space-y-6">
        {/* Commit + PR + workflow run context, consolidated */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {deployment.commit && (
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm shadow-slate-900/5">
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2 flex items-center gap-1.5">
                <GitBranch className="w-3.5 h-3.5" /> Commit
              </p>
              <p className="text-sm text-slate-700 leading-relaxed">{deployment.commit.message}</p>
              <p className="text-xs text-slate-400 mt-1.5">by {deployment.commit.author}</p>
              {deployment.commit.url && (
                <a
                  href={deployment.commit.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs text-blue-600 hover:text-blue-700 mt-2"
                >
                  <ExternalLink className="w-3 h-3" /> View on GitHub
                </a>
              )}
            </div>
          )}

          {relatedPullRequest ? (
            <a
              href={relatedPullRequest.url}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm shadow-slate-900/5 hover:border-blue-300 transition"
            >
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2 flex items-center gap-1.5">
                <GitPullRequest className="w-3.5 h-3.5" /> Pull request
              </p>
              <p className="text-sm text-slate-700 leading-relaxed">
                #{relatedPullRequest.number} {relatedPullRequest.title}
              </p>
              <p className="text-xs text-slate-400 mt-1.5">by {relatedPullRequest.author}</p>
            </a>
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-4 flex items-center justify-center text-xs text-slate-400">
              No matching pull request found for this commit
            </div>
          )}
        </div>

        {deployment.workflowRuns.length > 0 && (
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-3 flex items-center gap-1.5">
              <Workflow className="w-3.5 h-3.5" /> Workflow runs
            </p>
            <div className="space-y-2">
              {deployment.workflowRuns.map((run) => (
                <div key={run.id} className="flex items-center justify-between text-sm">
                  <span className="text-slate-600">{run.workflowName}</span>
                  <div className="flex items-center gap-2">
                    {run.url && (
                      <a
                        href={run.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-blue-600 hover:text-blue-700"
                      >
                        View run
                      </a>
                    )}
                    <StatusBadge status={run.conclusion ? (run.conclusion === 'success' ? 'SUCCESS' : 'FAILED') : run.status} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* AI Diagnosis / Analyst workspace */}
        {deployment.status === 'FAILED' ? (
          <AIDiagnosisCard deploymentId={deployment.id} initialReport={serializedReport} />
        ) : (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-6 text-center">
            <p className="text-sm font-medium text-emerald-700">This deployment completed without errors.</p>
            <p className="text-xs text-emerald-600/80 mt-1">
              No diagnosis needed — nothing for the AI analyst to investigate here.
            </p>
          </div>
        )}

        {/* Real SigNoz evidence links scoped to this deployment's window */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-3 flex items-center gap-1.5">
            <Activity className="w-3.5 h-3.5" /> Raw telemetry for this window
          </p>
          <div className="flex flex-wrap gap-3">
            <a
              href={buildSigNozLogsExplorerUrl(windowStartMs, windowEndMs)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-blue-600 bg-slate-50 border border-slate-200 px-3 py-2 rounded-lg transition"
            >
              <ScrollText className="w-3.5 h-3.5" /> Logs around this deployment
            </a>
            <a
              href={buildSigNozTracesExplorerUrl(windowStartMs, windowEndMs)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-blue-600 bg-slate-50 border border-slate-200 px-3 py-2 rounded-lg transition"
            >
              <ExternalLink className="w-3.5 h-3.5" /> Traces around this deployment
            </a>
          </div>
        </div>
      </main>
    </div>
  );
}
