import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { withSpan } from '@/lib/telemetry';
import { githubWebhookService } from '@/services/github/webhook';

const WEBHOOK_SECRET = process.env.GITHUB_WEBHOOK_SECRET || '';

function verifySignature(payload: string, signature: string | null): boolean {
  if (!signature || !WEBHOOK_SECRET) return true; // Skip in dev if secret not set
  const hmac = crypto.createHmac('sha256', WEBHOOK_SECRET);
  const digest = `sha256=${hmac.update(payload).digest('hex')}`;
  const a = Buffer.from(signature);
  const b = Buffer.from(digest);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

/**
 * app/api/webhooks/GitHub/route.ts
 *
 * Previously this route re-implemented deployment/workflow-run ingestion
 * inline, in parallel with services/github/webhook.ts — the two had
 * drifted (e.g. different status mapping, no pull_request handling here).
 * This route now only verifies the signature and delegates every event to
 * githubWebhookService.handle(), which is the single source of truth also
 * used by manual resync's underlying ingest layer.
 */
export async function POST(req: Request) {
  return withSpan('github.webhook.handle_request', { 'http.method': 'POST' }, async () => {
    const event = req.headers.get('x-github-event') || 'unknown';
    const signature = req.headers.get('x-hub-signature-256');
    const rawBody = await req.text();

    const isValid = await withSpan('github.webhook.verify_signature', { event }, async () => {
      return verifySignature(rawBody, signature);
    });

    if (!isValid) {
      return NextResponse.json({ error: 'Invalid signature' }, { status: 401 });
    }

    let payload: Record<string, unknown>;
    try {
      payload = JSON.parse(rawBody);
    } catch {
      return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 });
    }

    const repoGithubId = (payload.repository as { id?: number } | undefined)?.id?.toString();
    const repoName = (payload.repository as { name?: string } | undefined)?.name || 'unknown';

    return withSpan(
      'github.webhook.process_event',
      {
        'github.event': event,
        'github.repo_name': repoName,
        'github.repo_id': repoGithubId || 'none',
      },
      async () => {
        try {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const result = await githubWebhookService.handle(event, payload as any);
          return NextResponse.json({ success: true, eventProcessed: event, ...result });
        } catch (err) {
          console.error('[webhook] processing failed', err);
          return NextResponse.json(
            { error: err instanceof Error ? err.message : 'Webhook processing failed' },
            { status: 500 }
          );
        }
      }
    );
  });
}
