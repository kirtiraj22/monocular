import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { syncRepositoryFromGitHub } from '@/services/github/sync';
import { withSpan } from '@/lib/telemetry';

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session || !session.user?.githubId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await params;

  return withSpan('api.repositories.sync', { repositoryId: id }, async () => {
    const repository = await prisma.repository.findFirst({
      where: { id, user: { githubId: session.user!.githubId! } },
    });

    if (!repository) {
      return NextResponse.json({ error: 'Repository not found' }, { status: 404 });
    }

    try {
      const result = await syncRepositoryFromGitHub(id, session.accessToken);
      return NextResponse.json({ success: true, synced: result });
    } catch (err) {
      console.error('[api/repositories/sync] failed', err);
      return NextResponse.json(
        { error: err instanceof Error ? err.message : 'Sync failed' },
        { status: 500 }
      );
    }
  });
}
