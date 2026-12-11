import Groq from 'groq-sdk';
import { prisma } from '@/lib/prisma';
import { withSpan, getActiveTraceId } from '@/lib/telemetry';
import {
  fetchSigNozLogs,
  fetchSigNozTraces,
  buildSigNozTraceUrl,
  buildSigNozLogsExplorerUrl,
  buildSigNozTracesExplorerUrl,
} from '@/lib/signoz-client';

/**
 * lib/ai-agent.ts
 *
 * The "AI analyst workspace" chat agent. Distinct from lib/ai-analyzer.ts
 * (which auto-diagnoses a single failed deployment on webhook). This agent
 * is conversational and repository-scoped: it can inspect commits, PRs,
 * workflow runs, compare deployments, and query SigNoz logs/traces on
 * demand, across an open-ended investigation rather than one fixed report.
 *
 * Every tool call is logged with its arguments and a short evidence summary
 * so the UI can render "what the analyst checked" next to the final
 * answer — the assistant has to show its work.
 */

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY || '' });
const MODEL = 'llama-3.3-70b-versatile';
const MAX_TOOL_ROUNDS = 4;
const MAX_HISTORY_MESSAGES = 16;

export interface AgentToolCall {
  tool: string;
  args: Record<string, unknown>;
  summary: string;
  ok: boolean;
  evidence?: unknown;
  link?: string | null;
}

export interface AgentTurnResult {
  reply: string;
  toolCalls: AgentToolCall[];
  traceId: string | null;
  signozTraceUrl: string | null;
}

const TOOLS = [
  tool('fetch_recent_commits', 'Fetch the most recent commits on this repository from the synced GitHub history.', {
    count: { type: 'integer', description: 'How many commits to fetch (1-15).' },
  }),
  tool('fetch_pull_requests', 'Fetch recent pull requests for this repository.', {
    state: { type: 'string', enum: ['open', 'closed', 'all'], description: 'Filter by PR state.' },
    count: { type: 'integer', description: 'How many PRs to fetch (1-15).' },
  }),
  tool('fetch_workflow_runs', 'Fetch recent CI/CD workflow runs for this repository.', {
    count: { type: 'integer', description: 'How many workflow runs to fetch (1-15).' },
    conclusionFilter: {
      type: 'string',
      enum: ['any', 'failure', 'success'],
      description: 'Only return runs with this conclusion.',
    },
  }),
  tool(
    'compare_deployments',
    'Compare two deployments (by id) or "latest" vs "previous" on this repository — status, duration, commit, and branch differences.',
    {
      deploymentIdA: { type: 'string', description: 'First deployment id, or "latest".' },
      deploymentIdB: { type: 'string', description: 'Second deployment id, or "previous".' },
    }
  ),
  tool('query_signoz_logs', 'Query SigNoz for recent logs, optionally filtered by severity.', {
    severity: { type: 'string', enum: ['error', 'warn', 'info', 'all'] },
    minutesAgo: { type: 'integer', description: 'How far back to search, in minutes (default 30).' },
  }),
  tool('query_signoz_traces', 'Query SigNoz for recent traces/spans, optionally error-only.', {
    errorOnly: { type: 'boolean' },
    minutesAgo: { type: 'integer', description: 'How far back to search, in minutes (default 30).' },
  }),
  tool('open_signoz_trace', 'Produce a direct SigNoz URL for a specific trace id so the user can verify it themselves.', {
    traceId: { type: 'string', description: 'The trace id to open.' },
  }),
];

function tool(name: string, description: string, properties: Record<string, unknown>) {
  return {
    type: 'function' as const,
    function: {
      name,
      description,
      parameters: { type: 'object', properties, required: [] },
    },
  };
}

interface RepoCtx {
  repositoryId: string;
  owner: string;
  name: string;
  serviceName?: string;
}

export async function runAnalystTurn(
  repositoryId: string,
  userMessage: string
): Promise<AgentTurnResult> {
  return withSpan('analyst_agent.turn', { repositoryId }, async () => {
    const traceId = getActiveTraceId();

    const repository = await prisma.repository.findUnique({ where: { id: repositoryId } });
    if (!repository) throw new Error('Repository not found');

    const ctx: RepoCtx = {
      repositoryId,
      owner: repository.owner,
      name: repository.name,
      serviceName: process.env.SIGNOZ_SERVICE_NAME || process.env.OTEL_SERVICE_NAME,
    };

    await prisma.analystChatMessage.create({
      data: { repositoryId, role: 'user', content: userMessage },
    });

    const history = await prisma.analystChatMessage.findMany({
      where: { repositoryId },
      orderBy: { createdAt: 'desc' },
      take: MAX_HISTORY_MESSAGES,
    });
    const orderedHistory = history.reverse();

    type AgentMessage = Groq.Chat.Completions.ChatCompletionMessageParam;

    const systemPrompt = `You are Monocular's AI release analyst, investigating the GitHub repository ${ctx.owner}/${ctx.name}.
You are a real investigation agent, not a chatbot reciting guesses. You have tools that pull real,
synced GitHub data (commits, pull requests, workflow runs) and live SigNoz observability data
(logs, traces). Use tools to gather concrete evidence before answering — do not fabricate commit
SHAs, log lines, trace ids, or numbers. If a tool returns nothing useful, say so plainly instead of
inventing a plausible-sounding answer. When you cite evidence, make clear whether it came from
GitHub, SigNoz, or both. Keep the final answer concise and actionable — a release engineer reading
it should immediately understand what happened and what to check next.`;

    const messages: AgentMessage[] = [
      { role: 'system', content: systemPrompt },
      ...orderedHistory.slice(0, -1).map(
        (m): AgentMessage => ({
          role: m.role === 'assistant' ? 'assistant' : 'user',
          content: m.content,
        })
      ),
      { role: 'user', content: userMessage },
    ];

    const toolCallLog: AgentToolCall[] = [];

    for (let round = 0; round < MAX_TOOL_ROUNDS; round++) {
      const response = await withSpan('analyst_agent.reasoning_step', { round, model: MODEL }, () =>
        groq.chat.completions.create({
          model: MODEL,
          messages,
          tools: TOOLS,
          tool_choice: 'auto',
          temperature: 0.2,
        })
      );

      const choice = response.choices[0];
      const toolCalls = choice?.message?.tool_calls;

      if (!toolCalls || toolCalls.length === 0) {
        const finalText = choice?.message?.content?.trim() || 'I was not able to reach a conclusion from the available evidence.';

        await prisma.analystChatMessage.create({
          data: {
            repositoryId,
            role: 'assistant',
            content: finalText,
            toolCalls: toolCallLog as unknown as object,
          },
        });

        return {
          reply: finalText,
          toolCalls: toolCallLog,
          traceId,
          signozTraceUrl: traceId ? buildSigNozTraceUrl(traceId) : null,
        };
      }

      messages.push(choice.message);

      for (const call of toolCalls) {
        const args = safeJsonParse(call.function.arguments);
        const result = await executeAgentTool(call.function.name, args, ctx, toolCallLog);
        messages.push({ role: 'tool', tool_call_id: call.id, content: result });
      }
    }

    // Ran out of tool rounds — force a final answer from whatever's gathered.
    const finalResponse = await withSpan('analyst_agent.forced_synthesis', { model: MODEL }, () =>
      groq.chat.completions.create({
        model: MODEL,
        messages: [
          ...messages,
          { role: 'user', content: 'Give your best answer now based on everything gathered above.' },
        ],
        temperature: 0.2,
      })
    );

    const finalText =
      finalResponse.choices[0]?.message?.content?.trim() ||
      'I gathered evidence but could not synthesize a confident conclusion within the tool budget.';

    await prisma.analystChatMessage.create({
      data: {
        repositoryId,
        role: 'assistant',
        content: finalText,
        toolCalls: toolCallLog as unknown as object,
      },
    });

    return {
      reply: finalText,
      toolCalls: toolCallLog,
      traceId,
      signozTraceUrl: traceId ? buildSigNozTraceUrl(traceId) : null,
    };
  });
}

// ---------------------------------------------------------------------------
// Tool execution
// ---------------------------------------------------------------------------

async function executeAgentTool(
  name: string,
  args: Record<string, unknown>,
  ctx: RepoCtx,
  log: AgentToolCall[]
): Promise<string> {
  return withSpan(`analyst_agent.tool.${name}`, { repositoryId: ctx.repositoryId }, async () => {
    try {
      switch (name) {
        case 'fetch_recent_commits':
          return await toolFetchCommits(args, ctx, log);
        case 'fetch_pull_requests':
          return await toolFetchPullRequests(args, ctx, log);
        case 'fetch_workflow_runs':
          return await toolFetchWorkflowRuns(args, ctx, log);
        case 'compare_deployments':
          return await toolCompareDeployments(args, ctx, log);
        case 'query_signoz_logs':
          return await toolQuerySigNozLogs(args, ctx, log);
        case 'query_signoz_traces':
          return await toolQuerySigNozTraces(args, ctx, log);
        case 'open_signoz_trace':
          return toolOpenSigNozTrace(args, log);
        default:
          log.push({ tool: name, args, summary: 'Unknown tool requested', ok: false });
          return `Unknown tool "${name}".`;
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Tool execution failed';
      log.push({ tool: name, args, summary: `Error: ${message}`, ok: false });
      return `Tool "${name}" failed: ${message}`;
    }
  });
}

async function toolFetchCommits(args: Record<string, unknown>, ctx: RepoCtx, log: AgentToolCall[]) {
  const count = clamp(Number(args.count) || 5, 1, 15);
  const commits = await prisma.commit.findMany({
    where: { repositoryId: ctx.repositoryId },
    orderBy: { timestamp: 'desc' },
    take: count,
  });
  log.push({
    tool: 'fetch_recent_commits',
    args,
    summary: `Fetched ${commits.length} commit(s) from synced history`,
    ok: true,
    evidence: commits.map((c) => ({ sha: c.sha.slice(0, 7), message: c.message, author: c.author })),
  });
  if (commits.length === 0) return 'No synced commits found for this repository.';
  return JSON.stringify(
    commits.map((c) => ({ sha: c.sha, message: c.message, author: c.author, timestamp: c.timestamp, url: c.url })),
    null,
    2
  );
}

async function toolFetchPullRequests(args: Record<string, unknown>, ctx: RepoCtx, log: AgentToolCall[]) {
  const count = clamp(Number(args.count) || 5, 1, 15);
  const state = typeof args.state === 'string' ? args.state : 'all';
  const prs = await prisma.pullRequest.findMany({
    where: { repositoryId: ctx.repositoryId, ...(state !== 'all' ? { state } : {}) },
    orderBy: { updatedAt: 'desc' },
    take: count,
  });
  log.push({
    tool: 'fetch_pull_requests',
    args,
    summary: `Fetched ${prs.length} pull request(s) (state=${state})`,
    ok: true,
    evidence: prs.map((p) => ({ number: p.number, title: p.title, state: p.state, merged: p.merged })),
  });
  if (prs.length === 0) return `No pull requests found for state="${state}".`;
  return JSON.stringify(
    prs.map((p) => ({
      number: p.number,
      title: p.title,
      state: p.state,
      merged: p.merged,
      author: p.author,
      url: p.url,
      headBranch: p.headBranch,
      baseBranch: p.baseBranch,
      updatedAt: p.updatedAt,
    })),
    null,
    2
  );
}

async function toolFetchWorkflowRuns(args: Record<string, unknown>, ctx: RepoCtx, log: AgentToolCall[]) {
  const count = clamp(Number(args.count) || 5, 1, 15);
  const conclusionFilter = typeof args.conclusionFilter === 'string' ? args.conclusionFilter : 'any';
  const runs = await prisma.workflowRun.findMany({
    where: {
      repositoryId: ctx.repositoryId,
      ...(conclusionFilter !== 'any' ? { conclusion: conclusionFilter } : {}),
    },
    orderBy: { startedAt: 'desc' },
    take: count,
  });
  log.push({
    tool: 'fetch_workflow_runs',
    args,
    summary: `Fetched ${runs.length} workflow run(s) (conclusion=${conclusionFilter})`,
    ok: true,
    evidence: runs.map((r) => ({ workflowName: r.workflowName, status: r.status, conclusion: r.conclusion })),
  });
  if (runs.length === 0) return `No workflow runs found for conclusion="${conclusionFilter}".`;
  return JSON.stringify(
    runs.map((r) => ({
      workflowName: r.workflowName,
      status: r.status,
      conclusion: r.conclusion,
      startedAt: r.startedAt,
      finishedAt: r.finishedAt,
      url: r.url,
      deploymentId: r.deploymentId,
    })),
    null,
    2
  );
}

async function toolCompareDeployments(args: Record<string, unknown>, ctx: RepoCtx, log: AgentToolCall[]) {
  const idA = typeof args.deploymentIdA === 'string' ? args.deploymentIdA : 'latest';
  const idB = typeof args.deploymentIdB === 'string' ? args.deploymentIdB : 'previous';

  const recent = await prisma.deployment.findMany({
    where: { repositoryId: ctx.repositoryId },
    orderBy: { startedAt: 'desc' },
    take: 10,
    include: { commit: true },
  });

  const resolve = (ref: string, fallbackIndex: number) => {
    if (ref === 'latest') return recent[0];
    if (ref === 'previous') return recent[1];
    return recent.find((d) => d.id === ref) ?? recent[fallbackIndex];
  };

  const a = resolve(idA, 0);
  const b = resolve(idB, 1);

  if (!a || !b) {
    log.push({ tool: 'compare_deployments', args, summary: 'Not enough deployment history to compare', ok: false });
    return 'Not enough deployment history on this repository to compare two deployments yet.';
  }

  const durationA = a.finishedAt ? (a.finishedAt.getTime() - a.startedAt.getTime()) / 1000 : null;
  const durationB = b.finishedAt ? (b.finishedAt.getTime() - b.startedAt.getTime()) / 1000 : null;

  const comparison = {
    a: {
      id: a.id,
      branch: a.branch,
      status: a.status,
      startedAt: a.startedAt,
      durationSeconds: durationA,
      commit: a.commit ? { sha: a.commit.sha.slice(0, 7), message: a.commit.message } : null,
    },
    b: {
      id: b.id,
      branch: b.branch,
      status: b.status,
      startedAt: b.startedAt,
      durationSeconds: durationB,
      commit: b.commit ? { sha: b.commit.sha.slice(0, 7), message: b.commit.message } : null,
    },
    statusChanged: a.status !== b.status,
  };

  log.push({
    tool: 'compare_deployments',
    args,
    summary: `Compared deployment ${a.id.slice(0, 8)} (${a.status}) vs ${b.id.slice(0, 8)} (${b.status})`,
    ok: true,
    evidence: comparison,
  });

  return JSON.stringify(comparison, null, 2);
}

async function toolQuerySigNozLogs(args: Record<string, unknown>, ctx: RepoCtx, log: AgentToolCall[]) {
  const severity = (typeof args.severity === 'string' ? args.severity : 'error') as
    | 'error'
    | 'warn'
    | 'info'
    | 'all';
  const minutesAgo = clamp(Number(args.minutesAgo) || 30, 1, 1440);
  const endMs = Date.now();
  const startMs = endMs - minutesAgo * 60 * 1000;

  const result = await fetchSigNozLogs({ serviceName: ctx.serviceName, startMs, endMs, severity, limit: 25 });

  const summary = result.ok
    ? `Queried SigNoz logs (${severity}, last ${minutesAgo}m): ${result.records.length} record(s)`
    : `SigNoz log query failed: ${result.error}`;

  log.push({
    tool: 'query_signoz_logs',
    args,
    summary,
    ok: result.ok,
    evidence: result.records.slice(0, 10),
    link: buildSigNozLogsExplorerUrl(startMs, endMs),
  });

  if (!result.ok) return `SigNoz log query failed: ${result.error}. Do not invent log content.`;
  if (result.records.length === 0) return `No SigNoz logs matched severity="${severity}" in the last ${minutesAgo} minutes.`;
  return JSON.stringify(result.records.slice(0, 15), null, 2);
}

async function toolQuerySigNozTraces(args: Record<string, unknown>, ctx: RepoCtx, log: AgentToolCall[]) {
  const errorOnly = Boolean(args.errorOnly);
  const minutesAgo = clamp(Number(args.minutesAgo) || 30, 1, 1440);
  const endMs = Date.now();
  const startMs = endMs - minutesAgo * 60 * 1000;

  const result = await fetchSigNozTraces({ serviceName: ctx.serviceName, startMs, endMs, errorOnly, limit: 25 });

  const summary = result.ok
    ? `Queried SigNoz traces (errorOnly=${errorOnly}, last ${minutesAgo}m): ${result.spans.length} span(s)`
    : `SigNoz trace query failed: ${result.error}`;

  log.push({
    tool: 'query_signoz_traces',
    args,
    summary,
    ok: result.ok,
    evidence: result.spans.slice(0, 10),
    link: buildSigNozTracesExplorerUrl(startMs, endMs),
  });

  if (!result.ok) return `SigNoz trace query failed: ${result.error}. Do not invent trace data.`;
  if (result.spans.length === 0) return `No spans matched (errorOnly=${errorOnly}) in the last ${minutesAgo} minutes.`;
  return JSON.stringify(result.spans.slice(0, 15), null, 2);
}

function toolOpenSigNozTrace(args: Record<string, unknown>, log: AgentToolCall[]) {
  const traceId = typeof args.traceId === 'string' ? args.traceId.trim() : '';
  if (!traceId) {
    log.push({ tool: 'open_signoz_trace', args, summary: 'No trace id provided', ok: false });
    return 'No trace id was provided.';
  }
  const url = buildSigNozTraceUrl(traceId);
  log.push({ tool: 'open_signoz_trace', args, summary: `Built verification link for trace ${traceId.slice(0, 12)}…`, ok: true, link: url });
  return `SigNoz trace URL: ${url}`;
}

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, Number.isFinite(n) ? n : min));
}

function safeJsonParse(raw: string): Record<string, unknown> {
  try {
    const parsed = JSON.parse(raw);
    return typeof parsed === 'object' && parsed !== null ? parsed : {};
  } catch {
    return {};
  }
}
