import { prisma } from '@/lib/prisma';
import type {
  Repository,
  Deployment,
  Commit,
  WorkflowRun,
  PullRequest,
  ActivityEvent,
} from '@/generated/prisma/client';

export interface RepositoryWithRelations extends Repository {
  deployments: (Deployment & {
    commit: Commit | null;
    workflowRuns: WorkflowRun[];
  })[];
  commits: Commit[];
  pullRequests: PullRequest[];
  activityEvents: ActivityEvent[];
}

export interface SummaryRepository extends Repository {
  deployments: Deployment[];
  _count: {
    deployments: number;
    commits: number;
    pullRequests: number;
  };
}

export interface RepositoryHealth {
  totalDeployments: number;
  successCount: number;
  failedCount: number;
  successRate: number | null; // 0-100, null if no deployments yet
  openPullRequests: number;
  lastDeploymentStatus: string | null;
  lastDeploymentAt: string | null;
  avgDeployMinutes: number | null;
}

export const repositoryService = {
  async getUserRepositoriesSummary(githubUserId: string): Promise<SummaryRepository[]> {
    const user = await prisma.user.findUnique({
      where: { githubId: githubUserId },
      include: {
        repositories: {
          orderBy: { updatedAt: 'desc' },
          include: {
            deployments: {
              take: 1,
              orderBy: { startedAt: 'desc' },
            },
            _count: {
              select: {
                deployments: true,
                commits: true,
                pullRequests: true,
              },
            },
          },
        },
      },
    });

    return (user?.repositories || []) as SummaryRepository[];
  },

  async getRepositoryById(repositoryId: string, githubUserId: string): Promise<RepositoryWithRelations | null> {
    const repository = await prisma.repository.findFirst({
      where: {
        id: repositoryId,
        user: { githubId: githubUserId },
      },
      include: {
        deployments: {
          orderBy: { startedAt: 'desc' },
          take: 20,
          include: {
            commit: true,
            workflowRuns: {
              orderBy: { startedAt: 'desc' },
            },
          },
        },
        commits: {
          orderBy: { timestamp: 'desc' },
          take: 20,
        },
        pullRequests: {
          orderBy: { updatedAt: 'desc' },
          take: 20,
        },
        activityEvents: {
          orderBy: { occurredAt: 'desc' },
          take: 40,
        },
      },
    });

    return repository as RepositoryWithRelations | null;
  },

  async getRepositoryHealth(repositoryId: string): Promise<RepositoryHealth> {
    const [deployments, openPrCount] = await Promise.all([
      prisma.deployment.findMany({
        where: { repositoryId },
        orderBy: { startedAt: 'desc' },
        take: 25,
      }),
      prisma.pullRequest.count({ where: { repositoryId, state: 'open' } }),
    ]);

    const completed = deployments.filter((d) => d.status === 'SUCCESS' || d.status === 'FAILED');
    const successCount = completed.filter((d) => d.status === 'SUCCESS').length;
    const failedCount = completed.filter((d) => d.status === 'FAILED').length;

    const durations = completed
      .filter((d) => d.finishedAt)
      .map((d) => (d.finishedAt!.getTime() - d.startedAt.getTime()) / 60000)
      .filter((m) => m >= 0 && m < 180); // ignore pathological outliers

    const avgDeployMinutes =
      durations.length > 0 ? durations.reduce((a, b) => a + b, 0) / durations.length : null;

    return {
      totalDeployments: deployments.length,
      successCount,
      failedCount,
      successRate: completed.length > 0 ? Math.round((successCount / completed.length) * 100) : null,
      openPullRequests: openPrCount,
      lastDeploymentStatus: deployments[0]?.status ?? null,
      lastDeploymentAt: deployments[0]?.startedAt.toISOString() ?? null,
      avgDeployMinutes,
    };
  },
};
