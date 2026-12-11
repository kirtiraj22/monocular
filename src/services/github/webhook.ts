import { prisma } from '@/lib/prisma';
import type { Repository } from '@/generated/prisma/client';
import { ingestCommit, ingestPullRequest, ingestWorkflowRun } from './ingest';

// GitHub Payload Interfaces
interface GitHubCommit {
  id: string;
  message: string;
  author?: {
    name?: string;
    username?: string;
  };
  url?: string;
  timestamp?: string;
}

interface GitHubWorkflowRun {
  id: number;
  run_number?: number;
  name?: string;
  head_sha?: string;
  head_branch?: string;
  status: string;
  conclusion?: string | null;
  html_url?: string;
  created_at?: string;
  updated_at?: string;
}

interface GitHubPullRequest {
  number: number;
  title: string;
  state: string;
  merged?: boolean;
  merged_at?: string | null;
  user?: { login?: string };
  html_url: string;
  head?: { sha?: string; ref?: string };
  base?: { ref?: string };
  created_at: string;
  updated_at: string;
}

interface GitHubWebhookPayload {
  repository?: {
    id: number;
    name: string;
    full_name: string;
  };
  commits?: GitHubCommit[];
  workflow_run?: GitHubWorkflowRun;
  pull_request?: GitHubPullRequest;
}

/**
 * services/github/webhook.ts
 *
 * This is now the ONLY place webhook payloads are turned into DB writes.
 * app/api/webhooks/GitHub/route.ts (previously had its own parallel,
 * drifted copy of this logic) just does signature verification and hands
 * off to `handle()` below.
 */
export const githubWebhookService = {
  async handle(event: string, payload: GitHubWebhookPayload) {
    const githubRepoId = payload.repository?.id?.toString();

    let repository: Repository | null = null;
    if (githubRepoId) {
      repository = await prisma.repository.findUnique({ where: { githubRepoId } });
    }

    const webhookRecord = await prisma.webhookEvent.create({
      data: {
        event,
        payload: JSON.parse(JSON.stringify(payload)),
        repositoryId: repository?.id || null,
      },
    });

    if (!repository) {
      console.log(`[Webhook] Event '${event}' saved for unconnected repo: ${githubRepoId}`);
      return { success: true, message: 'Saved raw event (repo not connected)' };
    }

    switch (event) {
      case 'push':
        await this.handlePush(repository, payload);
        break;
      case 'workflow_run':
        await this.handleWorkflowRun(repository, payload);
        break;
      case 'pull_request':
        await this.handlePullRequest(repository, payload);
        break;
      default:
        console.log(`[Webhook] Unhandled event type '${event}' recorded.`);
        break;
    }

    return { success: true, eventId: webhookRecord.id };
  },

  async handlePush(repository: Repository, payload: GitHubWebhookPayload) {
    const commits = payload.commits || [];
    for (const c of commits) {
      await ingestCommit(repository, {
        sha: c.id,
        message: c.message,
        author: c.author?.name || c.author?.username || 'Unknown',
        url: c.url,
        timestamp: c.timestamp || new Date().toISOString(),
      });
    }
  },

  async handleWorkflowRun(repository: Repository, payload: GitHubWebhookPayload) {
    const run = payload.workflow_run;
    if (!run) return;

    await ingestWorkflowRun(repository, {
      id: String(run.id),
      runNumber: run.run_number ?? null,
      name: run.name || 'CI/CD Workflow',
      headSha: run.head_sha ?? null,
      headBranch: run.head_branch || repository.defaultBranch,
      status: run.status,
      conclusion: run.conclusion ?? null,
      url: run.html_url ?? null,
      createdAt: run.created_at || new Date().toISOString(),
      updatedAt: run.updated_at ?? null,
      triggerAiOnFailure: true, // live event — safe to fire the analyst automatically
    });
  },

  async handlePullRequest(repository: Repository, payload: GitHubWebhookPayload) {
    const pr = payload.pull_request;
    if (!pr) return;

    await ingestPullRequest(repository, {
      number: pr.number,
      title: pr.title,
      state: pr.state,
      merged: Boolean(pr.merged || pr.merged_at),
      author: pr.user?.login || 'Unknown',
      url: pr.html_url,
      headSha: pr.head?.sha ?? null,
      baseBranch: pr.base?.ref ?? null,
      headBranch: pr.head?.ref ?? null,
      createdAt: pr.created_at,
      updatedAt: pr.updated_at,
      mergedAt: pr.merged_at ?? null,
    });
  },
};
