'use client';

import Link from 'next/link';
import { GitCommit, GitPullRequest, Workflow, Rocket, Sparkles, ExternalLink } from 'lucide-react';
import StatusBadge from '@/components/StatusBadge';

export interface ActivityEventDTO {
  id: string;
  type: 'COMMIT' | 'PULL_REQUEST' | 'WORKFLOW_RUN' | 'DEPLOYMENT' | 'AI_DIAGNOSIS';
  title: string;
  description: string | null;
  status: string | null;
  url: string | null;
  actor: string | null;
  refId: string | null;
  occurredAt: string;
}

const ICON: Record<ActivityEventDTO['type'], React.ElementType> = {
  COMMIT: GitCommit,
  PULL_REQUEST: GitPullRequest,
  WORKFLOW_RUN: Workflow,
  DEPLOYMENT: Rocket,
  AI_DIAGNOSIS: Sparkles,
};

const ICON_TONE: Record<ActivityEventDTO['type'], string> = {
  COMMIT: 'bg-slate-100 text-slate-500',
  PULL_REQUEST: 'bg-violet-50 text-violet-600',
  WORKFLOW_RUN: 'bg-blue-50 text-blue-600',
  DEPLOYMENT: 'bg-blue-50 text-blue-600',
  AI_DIAGNOSIS: 'bg-amber-50 text-amber-600',
};

function linkFor(event: ActivityEventDTO): string | null {
  if (event.type === 'DEPLOYMENT' || event.type === 'WORKFLOW_RUN') {
    return event.refId ? `/deployments/${event.refId}` : null;
  }
  return null;
}

export default function RepositoryActivityTimeline({ events }: { events: ActivityEventDTO[] }) {
  if (events.length === 0) {
    return (
      <div className="p-10 text-center bg-white border border-dashed border-slate-200 rounded-xl text-slate-400 text-sm">
        No activity synced yet. Once commits, PRs, or workflow runs happen on GitHub, they&apos;ll show up here in
        real time.
      </div>
    );
  }

  return (
    <ol className="relative border-l border-slate-200 ml-3 space-y-5">
      {events.map((event) => {
        const Icon = ICON[event.type];
        const href = linkFor(event);
        const content = (
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-sm font-medium text-slate-800 truncate">{event.title}</p>
              {event.description && (
                <p className="text-xs text-slate-400 mt-0.5 truncate">{event.description}</p>
              )}
              <p className="text-[11px] text-slate-400 mt-1">
                {event.actor ? `${event.actor} · ` : ''}
                {new Date(event.occurredAt).toLocaleString()}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {event.status && <StatusBadge status={event.status} />}
              {event.url && !href && (
                <a
                  href={event.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className="text-slate-300 hover:text-blue-600 transition"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          </div>
        );

        return (
          <li key={event.id} className="ml-6 relative">
            <span
              className={`absolute -left-[34px] top-0 flex items-center justify-center w-6 h-6 rounded-full ring-4 ring-white ${ICON_TONE[event.type]}`}
            >
              <Icon className="w-3 h-3" />
            </span>
            {href ? (
              <Link
                href={href}
                className="block p-3.5 bg-white border border-slate-200 rounded-xl hover:border-blue-300 hover:shadow-sm transition"
              >
                {content}
              </Link>
            ) : (
              <div className="p-3.5 bg-white border border-slate-200 rounded-xl">{content}</div>
            )}
          </li>
        );
      })}
    </ol>
  );
}
