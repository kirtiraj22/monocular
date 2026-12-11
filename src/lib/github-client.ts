/**
 * lib/github-client.ts
 *
 * Thin fetch-based wrapper around the GitHub REST API. Centralizes auth,
 * pagination and error shape so both the initial-sync service and the AI
 * analyst tool loop hit GitHub the same way instead of hand-rolling fetch
 * calls in three different places.
 */

const GITHUB_API = 'https://api.github.com';

export interface GhCommit {
  sha: string;
  message: string;
  author: string;
  url: string;
  timestamp: string;
}

export interface GhPullRequest {
  number: number;
  title: string;
  state: string;
  merged: boolean;
  author: string;
  url: string;
  headSha: string | null;
  baseBranch: string | null;
  headBranch: string | null;
  createdAt: string;
  updatedAt: string;
  mergedAt: string | null;
}

export interface GhWorkflowRun {
  id: number;
  runNumber: number;
  name: string;
  headSha: string;
  headBranch: string;
  status: string;
  conclusion: string | null;
  url: string;
  createdAt: string;
  updatedAt: string;
}

export interface GhRepoDetails {
  defaultBranch: string;
  isPrivate: boolean;
  description: string | null;
}

export class GitHubApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
    this.name = 'GitHubApiError';
  }
}

function authHeader(token?: string): Record<string, string> {
  const t = token || process.env.GITHUB_TOKEN || process.env.GITHUB_APP_TOKEN || '';
  return t ? { Authorization: `Bearer ${t}` } : {};
}

async function ghFetch<T>(path: string, token?: string): Promise<T> {
  const res = await fetch(`${GITHUB_API}${path}`, {
    headers: {
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      ...authHeader(token),
    },
    cache: 'no-store',
  });

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new GitHubApiError(`GitHub API ${res.status} for ${path}: ${text.slice(0, 300)}`, res.status);
  }

  return res.json() as Promise<T>;
}

export async function fetchRepoDetails(owner: string, repo: string, token?: string): Promise<GhRepoDetails> {
  interface Raw {
    default_branch: string;
    private: boolean;
    description: string | null;
  }
  const json = await ghFetch<Raw>(`/repos/${owner}/${repo}`, token);
  return {
    defaultBranch: json.default_branch,
    isPrivate: json.private,
    description: json.description,
  };
}

export async function fetchRecentCommits(
  owner: string,
  repo: string,
  branch: string,
  perPage = 30,
  token?: string
): Promise<GhCommit[]> {
  interface Raw {
    sha: string;
    html_url: string;
    commit: { message: string; author?: { name?: string; date?: string } };
  }
  const json = await ghFetch<Raw[]>(
    `/repos/${owner}/${repo}/commits?sha=${encodeURIComponent(branch)}&per_page=${perPage}`,
    token
  );
  return json.map((c) => ({
    sha: c.sha,
    message: c.commit?.message || '',
    author: c.commit?.author?.name || 'Unknown',
    url: c.html_url,
    timestamp: c.commit?.author?.date || new Date().toISOString(),
  }));
}

export async function fetchRecentPullRequests(
  owner: string,
  repo: string,
  perPage = 20,
  token?: string
): Promise<GhPullRequest[]> {
  interface Raw {
    number: number;
    title: string;
    state: string;
    merged_at: string | null;
    user?: { login?: string };
    html_url: string;
    head?: { sha?: string; ref?: string };
    base?: { ref?: string };
    created_at: string;
    updated_at: string;
  }
  const json = await ghFetch<Raw[]>(
    `/repos/${owner}/${repo}/pulls?state=all&sort=updated&direction=desc&per_page=${perPage}`,
    token
  );
  return json.map((pr) => ({
    number: pr.number,
    title: pr.title,
    state: pr.state,
    merged: Boolean(pr.merged_at),
    author: pr.user?.login || 'Unknown',
    url: pr.html_url,
    headSha: pr.head?.sha ?? null,
    baseBranch: pr.base?.ref ?? null,
    headBranch: pr.head?.ref ?? null,
    createdAt: pr.created_at,
    updatedAt: pr.updated_at,
    mergedAt: pr.merged_at,
  }));
}

export async function fetchRecentWorkflowRuns(
  owner: string,
  repo: string,
  perPage = 20,
  token?: string
): Promise<GhWorkflowRun[]> {
  interface Raw {
    id: number;
    run_number: number;
    name: string;
    head_sha: string;
    head_branch: string;
    status: string;
    conclusion: string | null;
    html_url: string;
    created_at: string;
    updated_at: string;
  }
  interface Wrapped {
    workflow_runs: Raw[];
  }
  const json = await ghFetch<Wrapped>(
    `/repos/${owner}/${repo}/actions/runs?per_page=${perPage}`,
    token
  );
  return (json.workflow_runs || []).map((r) => ({
    id: r.id,
    runNumber: r.run_number,
    name: r.name || 'CI/CD Workflow',
    headSha: r.head_sha,
    headBranch: r.head_branch,
    status: r.status,
    conclusion: r.conclusion,
    url: r.html_url,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  }));
}

export interface CommitDiffFile {
  filename: string;
  status: string;
  additions: number;
  deletions: number;
  patch?: string;
}

export interface CommitDiffResult {
  sha: string;
  message: string;
  author: string;
  url: string;
  files: CommitDiffFile[];
}

export interface GitDiffError {
  sha: string;
  error: string;
}

export async function fetchGitDiff(
  owner: string,
  repo: string,
  sha: string,
  maxPatchChars = 4000,
  token?: string
): Promise<CommitDiffResult | GitDiffError> {
  try {
    interface GhFile {
      filename: string;
      status: string;
      additions: number;
      deletions: number;
      patch?: string;
    }
    interface GhCommitResponse {
      sha: string;
      html_url: string;
      commit: { message: string; author?: { name?: string } };
      files?: GhFile[];
    }
    const json = await ghFetch<GhCommitResponse>(`/repos/${owner}/${repo}/commits/${sha}`, token);
    const files: CommitDiffFile[] = (json.files || []).slice(0, 8).map((f) => ({
      filename: f.filename,
      status: f.status,
      additions: f.additions,
      deletions: f.deletions,
      patch: typeof f.patch === 'string' ? f.patch.slice(0, maxPatchChars) : undefined,
    }));
    return {
      sha: json.sha,
      message: json.commit?.message || '',
      author: json.commit?.author?.name || 'Unknown',
      url: json.html_url,
      files,
    };
  } catch (err) {
    return { sha, error: err instanceof Error ? err.message : 'Unknown error fetching commit diff' };
  }
}

export async function fetchRecentDiffs(
  owner: string,
  repo: string,
  shas: string[],
  maxCommits = 2,
  token?: string
): Promise<Array<CommitDiffResult | GitDiffError>> {
  const results: Array<CommitDiffResult | GitDiffError> = [];
  for (const sha of shas.slice(0, maxCommits)) {
    results.push(await fetchGitDiff(owner, repo, sha, 4000, token));
  }
  return results;
}
