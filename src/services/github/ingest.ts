import { prisma } from '@/lib/prisma';
import type { Repository } from '@/generated/prisma/client';
import { withSpan } from '@/lib/telemetry';
import { analyzeDeploymentFailure } from '@/lib/ai-analyzer';

/**
 * services/github/ingest.ts
 *
 * Single source of truth for turning GitHub data (from either the REST API
 * during initial sync, or a live webhook payload) into Monocular's DB rows.
 * Previously this logic was duplicated (and had drifted) between
 * services/github/webhook.ts and app/api/webhooks/GitHub/route.ts. Both now
 * call through here so a push and a resync produce identical data.
 */

export interface NormalizedCommit {
  sha: string;
  message: string;
  author: string;
  url?: string;
  timestamp: string | Date;
}

export interface NormalizedPullRequest {
  number: number;
  title: string;
  state: string;
  merged: boolean;
  author: string;
  url: string;
  headSha: string | null;
  baseBranch: string | null;
  headBranch: string | null;
  createdAt: string | Date;
  updatedAt: string | Date;
  mergedAt: string | Date | null;
}

export interface NormalizedWorkflowRun {
  id: string; // GitHub run id, stringified
  runNumber?: number | null;
  name: string;
  headSha: string | null;
  headBranch: string;
  status: string; // queued | in_progress | completed
  conclusion: string | null; // success | failure | cancelled | ...
  url?: string | null;
  createdAt: string | Date;
  updatedAt: string | Date | null;
  /** true if this row came from a live webhook (used only for AI auto-trigger) */
  triggerAiOnFailure?: boolean;
}

function deploymentStatusFor(status: string, conclusion: string | null): string {
  if (status !== 'completed') return 'IN_PROGRESS';
  return conclusion === 'success' ? 'SUCCESS' : 'FAILED';
}

export async function ingestCommit(repository: Repository, commit: NormalizedCommit) {
  const row = await prisma.commit.upsert({
    where: { sha: commit.sha },
    update: {
      message: commit.message,
      author: commit.author,
      url: commit.url,
      timestamp: new Date(commit.timestamp),
    },
    create: {
      sha: commit.sha,
      message: commit.message,
      author: commit.author,
      url: commit.url,
      timestamp: new Date(commit.timestamp),
      repositoryId: repository.id,
    },
  });

  await prisma.activityEvent.create({
    data: {
      repositoryId: repository.id,
      type: 'COMMIT',
      title: commit.message.split('\n')[0].slice(0, 140),
      description: `by ${commit.author}`,
      status: null,
      url: commit.url,
      actor: commit.author,
      refId: row.id,
      occurredAt: new Date(commit.timestamp),
    },
  });

  return row;
}

export async function ingestPullRequest(repository: Repository, pr: NormalizedPullRequest) {
  const status = pr.merged ? 'MERGED' : pr.state === 'open' ? 'OPEN' : 'CLOSED';

  const row = await prisma.pullRequest.upsert({
    where: { repositoryId_number: { repositoryId: repository.id, number: pr.number } },
    update: {
      title: pr.title,
      state: pr.state,
      merged: pr.merged,
      author: pr.author,
      url: pr.url,
      headSha: pr.headSha,
      baseBranch: pr.baseBranch,
      headBranch: pr.headBranch,
      updatedAt: new Date(pr.updatedAt),
      mergedAt: pr.mergedAt ? new Date(pr.mergedAt) : null,
    },
    create: {
      repositoryId: repository.id,
      number: pr.number,
      title: pr.title,
      state: pr.state,
      merged: pr.merged,
      author: pr.author,
      url: pr.url,
      headSha: pr.headSha,
      baseBranch: pr.baseBranch,
      headBranch: pr.headBranch,
      createdAt: new Date(pr.createdAt),
      updatedAt: new Date(pr.updatedAt),
      mergedAt: pr.mergedAt ? new Date(pr.mergedAt) : null,
    },
  });

  await prisma.activityEvent.create({
    data: {
      repositoryId: repository.id,
      type: 'PULL_REQUEST',
      title: `#${pr.number} ${pr.title}`,
      description: pr.headBranch && pr.baseBranch ? `${pr.headBranch} → ${pr.baseBranch}` : null,
      status,
      url: pr.url,
      actor: pr.author,
      refId: row.id,
      occurredAt: new Date(pr.updatedAt),
    },
  });

  return row;
}

/**
 * Creates/updates the Deployment + WorkflowRun rows for a workflow run, then
 * records both a WORKFLOW_RUN and (on completion) a DEPLOYMENT activity
 * event. Returns the deployment so callers can chain (e.g. auto-trigger AI
 * diagnosis on failure).
 */
export async function ingestWorkflowRun(repository: Repository, run: NormalizedWorkflowRun) {
  return withSpan(
    'ingest.workflow_run',
    { repositoryId: repository.id, runId: run.id, status: run.status },
    async () => {
      let commitId: string | null = null;
      if (run.headSha) {
        const commit = await prisma.commit.findUnique({ where: { sha: run.headSha } });
        commitId = commit?.id ?? null;
      }

      const status = deploymentStatusFor(run.status, run.conclusion);

      let deployment = await prisma.deployment.findFirst({
        where: { repositoryId: repository.id, githubDeploymentId: run.id },
      });

      if (!deployment) {
        deployment = await prisma.deployment.create({
          data: {
            repositoryId: repository.id,
            commitId,
            branch: run.headBranch || repository.defaultBranch,
            status,
            githubDeploymentId: run.id,
            startedAt: new Date(run.createdAt),
            finishedAt: run.updatedAt && run.status === 'completed' ? new Date(run.updatedAt) : null,
          },
        });
      } else {
        deployment = await prisma.deployment.update({
          where: { id: deployment.id },
          data: {
            status,
            commitId: commitId ?? deployment.commitId,
            finishedAt: run.updatedAt && run.status === 'completed' ? new Date(run.updatedAt) : deployment.finishedAt,
          },
        });
      }

      await prisma.workflowRun.upsert({
        where: { repositoryId_runId: { repositoryId: repository.id, runId: run.id } },
        update: {
          status: run.status,
          conclusion: run.conclusion,
          finishedAt: run.updatedAt ? new Date(run.updatedAt) : null,
          url: run.url ?? undefined,
        },
        create: {
          repositoryId: repository.id,
          deploymentId: deployment.id,
          workflowName: run.name,
          status: run.status,
          conclusion: run.conclusion,
          runId: run.id,
          runNumber: run.runNumber ?? null,
          url: run.url ?? null,
          startedAt: new Date(run.createdAt),
          finishedAt: run.updatedAt ? new Date(run.updatedAt) : null,
        },
      });

      await prisma.activityEvent.create({
        data: {
          repositoryId: repository.id,
          type: 'WORKFLOW_RUN',
          title: run.name,
          description: `Run #${run.runNumber ?? run.id} on ${run.headBranch}`,
          status: run.status === 'completed' ? status : 'IN_PROGRESS',
          url: run.url,
          refId: deployment.id,
          occurredAt: new Date(run.updatedAt || run.createdAt),
        },
      });

      if (run.status === 'completed') {
        await prisma.activityEvent.create({
          data: {
            repositoryId: repository.id,
            type: 'DEPLOYMENT',
            title: `Deployment ${status === 'SUCCESS' ? 'succeeded' : 'failed'} on ${run.headBranch}`,
            description: run.name,
            status,
            refId: deployment.id,
            occurredAt: new Date(run.updatedAt || run.createdAt),
          },
        });
      }

      if (run.triggerAiOnFailure && run.status === 'completed' && run.conclusion === 'failure') {
        analyzeDeploymentFailure(deployment.id).catch((err) => {
          console.error('[ingest] Auto AI analysis failed:', err);
        });
      }

      return deployment;
    }
  );
}
