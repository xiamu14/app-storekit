import { type Commit } from "./types";

export function commitQueue<T>(
  existingCommits: Commit<T>[],
  oldData: T | undefined,
  maxCommits: number
): Commit<T>[] {
  if (!oldData) return [];
  const commitId = crypto.randomUUID();
  const newCommit: Commit<T> = {
    id: commitId,
    ts: Date.now(),
    data: oldData,
  };
  return [...existingCommits, newCommit].slice(-maxCommits);
}
