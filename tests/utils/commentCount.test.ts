import { describe, expect, it } from 'vitest'
import type { DevtoComment } from '../../shared/types/devto'
import { countDevtoComments, resolveCommentCount } from '../../utils/commentCount'

const comment = (id: string, children?: DevtoComment[]): DevtoComment => ({
  id_code: id,
  body_html: '<p>Hi</p>',
  created_at: '2026-01-01T00:00:00Z',
  user: { name: 'Jane', username: 'jane', profile_image: null },
  children,
})

describe('comment counting', () => {
  it('counts top-level comments and nested replies', () => {
    const comments = [
      comment('1', [comment('1a', [comment('1a1')]), comment('1b')]),
      comment('2'),
    ]

    expect(countDevtoComments(comments)).toBe(5)
  })

  it('returns zero for an empty thread', () => {
    expect(countDevtoComments([])).toBe(0)
  })

  it('uses loaded comments when the cached article count is stale', () => {
    const comments = [comment('1', [comment('1a')])]

    expect(resolveCommentCount(comments, 0)).toBe(2)
  })

  it('falls back to the article count when comments are unavailable', () => {
    expect(resolveCommentCount(null, 7)).toBe(7)
    expect(resolveCommentCount(undefined, 3)).toBe(3)
  })
})
