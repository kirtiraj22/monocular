import { prisma } from '@/lib/prisma';
import { withSpan } from '@/lib/telemetry';
import {
  fetchRepoDetails,
  fetchRecentCommits,
  fetchRecentPullRequests,
  fetchRecentWorkflowRuns,
} from '@/lib/github-client';
import { ingestCommit, ingestPullRequest, ingestWorkflowRun } from './ingest';

/**
 * services/github/sync.ts
 *
 * Runs the moment a repository is connected (and again on manual resync).
 * Without this, a newly-connected repo sits empty until GitHub happens to
 * send a webhook — which makes every fresh demo look broken. This pulls a
 * real, bounded slice of history directly from the GitHub REST API so the
 * workspace is populated immediately.
 */

const SYNC_COMMIT_COUNT = 30;
const SYNC_PR_COUNT = 20;
const SYNC_WORKFLOW_RUN_COUNT = 20;

export async function syncRepositoryFromGitHub(repositoryId: string, accessToken?: string) {
  return withSpan('sync.repository', { repositoryId }, async () => {
    const repository = await prisma.repository.findUnique({ where: { id: repositoryId } });
    if (!repository) throw new Error('Repository not found');

    await prisma.repository.update({
      where: { id: repositoryId },
      data: { syncStatus: 'SYNCING', syncError: null },
    });

    try {
      const details = await withSpan('sync.fetch_repo_details', { repositoryId }, () =>
        fetchRepoDetails(repository.owner, repository.name, accessToken)
      );

      const branch = details.defaultBranch || repository.defaultBranch;

      const [commits, pullRequests, workflowRuns] = await Promise.all([
        withSpan('sync.fetch_commits', { repositoryId }, () =>
          fetchRecentCommits(repository.owner, repository.name, branch, SYNC_COMMIT_COUNT, accessToken)
        ),
        withSpan('sync.fetch_pull_requests', { repositoryId }, () =>
          fetchRecentPullRequests(repository.owner, repository.name, SYNC_PR_COUNT, accessToken)
        ),
        withSpan('sync.fetch_workflow_runs', { repositoryId }, () =>
          fetchRecentWorkflowRuns(repository.owner, repository.name, SYNC_WORKFLOW_RUN_COUNT, accessToken)
        ),
      ]);

      // Commits first — workflow runs link to them via headSha.
      await withSpan('sync.ingest_commits', { repositoryId, count: commits.length }, async () => {
        for (const c of commits) {
          await ingestCommit(repository, c);
        }
      });

      await withSpan('sync.ingest_pull_requests', { repositoryId, count: pullRequests.length }, async () => {
        for (const pr of pullRequests) {
          await ingestPullRequest(repository, pr);
        }
      });

      await withSpan('sync.ingest_workflow_runs', { repositoryId, count: workflowRuns.length }, async () => {
        // Oldest first so Deployment/WorkflowRun rows land in a sane order.
        const ordered = [...workflowRuns].sort(
          (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
        );
        for (const run of ordered) {
          await ingestWorkflowRun(repository, {
            id: String(run.id),
            runNumber: run.runNumber,
            name: run.name,
            headSha: run.headSha,
            headBranch: run.headBranch || branch,
            status: run.status,
            conclusion: run.conclusion,
            url: run.url,
            createdAt: run.createdAt,
            updatedAt: run.updatedAt,
            triggerAiOnFailure: false, // don't fire N Groq calls during backfill
          });
        }
      });

      await prisma.repository.update({
        where: { id: repositoryId },
        data: {
          syncStatus: 'SYNCED',
          lastSyncedAt: new Date(),
          defaultBranch: branch,
          isPrivate: details.isPrivate,
        },
      });

      return {
        commits: commits.length,
        pullRequests: pullRequests.length,
        workflowRuns: workflowRuns.length,
      };
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown sync error';
      await prisma.repository.update({
        where: { id: repositoryId },
        data: { syncStatus: 'FAILED', syncError: message },
      });
      throw err;
    }
  });
}
