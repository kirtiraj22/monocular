/**
 * lib/git-diff.ts
 *
 * Deprecated re-export shim. The implementation moved to
 * lib/github-client.ts so all GitHub REST calls (commits, PRs, workflow
 * runs, diffs) live in one authenticated client instead of being scattered.
 * Kept here so existing imports (`@/lib/git-diff`) don't break.
 */
export {
  fetchGitDiff,
  fetchRecentDiffs,
  type CommitDiffFile,
  type CommitDiffResult,
  type GitDiffError,
} from './github-client';
