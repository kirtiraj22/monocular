import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { fetchSigNozMetricsSummary, buildSigNozTracesExplorerUrl } from '@/lib/signoz-client';

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if (!session || !session.user?.githubId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await params;
  const repository = await prisma.repository.findFirst({
    where: { id, user: { githubId: session.user.githubId } },
  });
  if (!repository) {
    return NextResponse.json({ error: 'Repository not found' }, { status: 404 });
  }

  const windowMinutes = 60;
  const summary = await fetchSigNozMetricsSummary({
    serviceName: process.env.SIGNOZ_SERVICE_NAME || process.env.OTEL_SERVICE_NAME,
    windowMinutes,
  });

  const endMs = Date.now();
  const startMs = endMs - windowMinutes * 60 * 1000;

  return NextResponse.json({
    ...summary,
    tracesExplorerUrl: buildSigNozTracesExplorerUrl(startMs, endMs),
  });
}
