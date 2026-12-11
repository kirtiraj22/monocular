import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { runAnalystTurn } from '@/lib/ai-agent';
import { withSpan } from '@/lib/telemetry';

async function assertOwnedRepository(id: string, githubId: string) {
  return prisma.repository.findFirst({ where: { id, user: { githubId } } });
}

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if (!session || !session.user?.githubId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await params;
  const repository = await assertOwnedRepository(id, session.user.githubId);
  if (!repository) {
    return NextResponse.json({ error: 'Repository not found' }, { status: 404 });
  }

  const messages = await prisma.analystChatMessage.findMany({
    where: { repositoryId: id },
    orderBy: { createdAt: 'asc' },
    take: 100,
  });

  return NextResponse.json({ messages });
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if (!session || !session.user?.githubId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await params;
  const repository = await assertOwnedRepository(id, session.user.githubId);
  if (!repository) {
    return NextResponse.json({ error: 'Repository not found' }, { status: 404 });
  }

  const { message } = await req.json().catch(() => ({ message: '' }));
  if (!message || typeof message !== 'string' || !message.trim()) {
    return NextResponse.json({ error: 'message is required' }, { status: 400 });
  }

  return withSpan('api.repositories.chat', { repositoryId: id }, async () => {
    try {
      const result = await runAnalystTurn(id, message.trim());
      return NextResponse.json(result);
    } catch (err) {
      console.error('[api/repositories/chat] failed', err);
      return NextResponse.json(
        { error: err instanceof Error ? err.message : 'Analyst agent failed' },
        { status: 500 }
      );
    }
  });
}
