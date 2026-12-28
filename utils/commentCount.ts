import type { DevtoComment } from '../shared/types/devto'

export function countDevtoComments(comments: DevtoComment[]): number {
  return comments.reduce(
    (total, comment) => total + 1 + countDevtoComments(comment.children ?? []),
    0,
  )
}

export function resolveCommentCount(
  comments: DevtoComment[] | null | undefined,
  fallbackCount: number,
): number {
  return comments ? countDevtoComments(comments) : fallbackCount
}
