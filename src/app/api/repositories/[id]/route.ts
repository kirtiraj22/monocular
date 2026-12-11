import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { repositoryService } from '@/services/repository';

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);

  if (!session || !session.user?.githubId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    // BUG FIX: previously destructured `{ id }` from the awaited params but
    // then queried with the *un-awaited* `params.id`, which is undefined /
    // a Promise under Next 15's async params, breaking every workspace load.
    const { id } = await params;

    const repository = await repositoryService.getRepositoryById(id, session.user.githubId);

    if (!repository) {
      return NextResponse.json({ error: 'Repository not found' }, { status: 404 });
    }

    const health = await repositoryService.getRepositoryHealth(id);

    return NextResponse.json({ repository, health });
  } catch (error: unknown) {
    console.error('Error fetching repository:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
