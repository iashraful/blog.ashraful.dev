import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { readFileSync } from 'node:fs'
import {
  getDevtoAllArticles,
  getDevtoArticle,
  getDevtoArticleEngagement,
  getDevtoArticlePage,
  getDevtoArticles,
  getDevtoArticlesByTag,
  getDevtoComments,
  getDevtoFollowers,
  getDevtoRelatedArticles,
  getDevtoUser,
  rankRelatedArticles,
} from '../../server/utils/devto'

process.env.DEVTO_CACHE = 'false'

const fetchMock = vi.fn()

afterEach(() => {
  fetchMock.mockReset()
  vi.unstubAllGlobals()
})

describe('DEV server client requests', () => {
  it('fetches the public user by URL-encoded username without authentication', async () => {
    vi.stubGlobal('$fetch', fetchMock.mockResolvedValue({ id: 1 }))

    await getDevtoUser('ashraful islam')

    expect(fetchMock).toHaveBeenCalledWith(
      'https://dev.to/api/users/by_username?url=ashraful%20islam',
    )
  })

  it('fetches authenticated published articles with the private API key', async () => {
    vi.stubGlobal('$fetch', fetchMock.mockResolvedValue([]))

    await getDevtoArticles('server-secret', 1)

    expect(fetchMock).toHaveBeenCalledWith('https://dev.to/api/articles/me/published?page=1&per_page=12', {
      headers: { 'api-key': 'server-secret' },
    })
  })

  it('fetches a requested page of the authenticated user\'s published articles', async () => {
    vi.stubGlobal('$fetch', fetchMock.mockResolvedValue([]))

    await getDevtoArticles('server-secret', 2)

    expect(fetchMock).toHaveBeenCalledWith(
      'https://dev.to/api/articles/me/published?page=2&per_page=12',
      { headers: { 'api-key': 'server-secret' } },
    )
  })

  it.each([undefined, '', '0', '1.5', '-1', 'words'])('rejects invalid article page %j before calling DEV', async (page) => {
    await expect(getDevtoArticles('server-secret', page)).rejects.toMatchObject({
      statusCode: 400,
      statusMessage: 'Article page is invalid',
    })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('fetches an exact tag archive for the configured username', async () => {
    vi.stubGlobal('$fetch', fetchMock.mockResolvedValue([]))

    await getDevtoArticlesByTag('ashraful islam', 'vue-nuxt', 3)

    expect(fetchMock).toHaveBeenCalledWith(
      'https://dev.to/api/articles?username=ashraful%20islam&tag=vue-nuxt&page=3&per_page=12',
    )
  })

  it.each(['', '   ', '../x', 'tag/with/slash'])('rejects invalid tags before calling DEV', async (tag) => {
    await expect(getDevtoArticlesByTag('ashraful', tag, 1)).rejects.toMatchObject({
      statusCode: 404,
      statusMessage: 'Tag not found',
    })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('rejects a whitespace-only API key before calling DEV', async () => {
    await expect(getDevtoArticles('   ', 1)).rejects.toMatchObject({
      statusCode: 500,
      statusMessage: 'DEV API is not configured',
    })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('rejects a user request when the username is absent', async () => {
    await expect(getDevtoUser('')).rejects.toMatchObject({
      statusCode: 500,
      statusMessage: 'DEV username is not configured',
    })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('fetches every page of followers with the private API key', async () => {
    const firstPage = Array.from({ length: 1000 }, (_, id) => ({ id }))
    const lastPage = [{ id: 1000 }]
    vi.stubGlobal('$fetch', fetchMock
      .mockResolvedValueOnce(firstPage)
      .mockResolvedValueOnce(lastPage))

    await expect(getDevtoFollowers('server-secret')).resolves.toEqual([...firstPage, ...lastPage])
    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      'https://dev.to/api/followers/users?page=1&per_page=1000&sort=-created_at',
      { headers: { 'api-key': 'server-secret' } },
    )
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      'https://dev.to/api/followers/users?page=2&per_page=1000&sort=-created_at',
      { headers: { 'api-key': 'server-secret' } },
    )
  })

  it('fetches all articles with per_page 200 without authentication', async () => {
    vi.stubGlobal('$fetch', fetchMock.mockResolvedValue([]))

    await getDevtoAllArticles('ashraful')

    expect(fetchMock).toHaveBeenCalledWith(
      'https://dev.to/api/articles?username=ashraful&per_page=200',
    )
  })
})

describe('DEV server client article requests', () => {
  it('fetches a public article by encoded username and slug without authentication', async () => {
    vi.stubGlobal('$fetch', fetchMock.mockResolvedValue({ id: 42 }))

    await getDevtoArticle('ashraful name', 'building-a-blog-42')

    expect(fetchMock).toHaveBeenCalledWith(
      'https://dev.to/api/articles/ashraful%20name/building-a-blog-42',
    )
  })

  it.each(['', '   '])('rejects a missing slug %j before calling DEV', async (slug) => {
    await expect(getDevtoArticle('ashraful', slug)).rejects.toMatchObject({
      statusCode: 400,
      statusMessage: 'Article slug is required',
    })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('accepts a slug with leading hyphen (valid on DEV)', async () => {
    vi.stubGlobal('$fetch', fetchMock.mockResolvedValue({ id: 42 }))

    await getDevtoArticle('ashraful', '-what-is-load-balancing-3pap')

    expect(fetchMock).toHaveBeenCalledWith(
      'https://dev.to/api/articles/ashraful/-what-is-load-balancing-3pap',
    )
  })

  it.each(['../x', '?', 'building-a-blog-\u0000-42'])('rejects a malformed nonblank slug %j before calling DEV', async (slug) => {
    await expect(getDevtoArticle('ashraful', slug)).rejects.toMatchObject({
      statusCode: 400,
      statusMessage: 'Article slug is invalid',
    })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('maps an upstream article 404 to a sanitized response', async () => {
    vi.stubGlobal('$fetch', fetchMock.mockRejectedValue({
      response: { status: 404 },
      message: 'request included server-secret',
    }))

    await expect(getDevtoArticle('ashraful', 'missing-article')).rejects.toMatchObject({
      statusCode: 404,
      statusMessage: 'Article not found',
    })
  })

  it('maps an unknown upstream failure to a sanitized 502 response', async () => {
    vi.stubGlobal('$fetch', fetchMock.mockRejectedValue(new Error('server-secret')))

    await expect(getDevtoUser('ashraful')).rejects.toMatchObject({
      statusCode: 502,
      statusMessage: 'DEV request failed',
    })
  })
})

describe('DEV user handler configuration', () => {
  it('reads the public DEV username', async () => {
    const event = {}
    const handlerMock = vi.fn((handler) => handler)
    const runtimeConfigMock = vi.fn(() => ({
      devToApiKey: 'server-secret',
      public: { devToUsername: 'ashraful' },
    }))
    vi.stubGlobal('defineEventHandler', handlerMock)
    vi.stubGlobal('useRuntimeConfig', runtimeConfigMock)
    vi.stubGlobal('$fetch', fetchMock.mockResolvedValue({ id: 1 }))

    const { default: handler } = await import('../../server/api/devto/user.get')
    await handler(event)

    expect(runtimeConfigMock).toHaveBeenCalledWith(event)
    expect(fetchMock).toHaveBeenCalledWith(
      'https://dev.to/api/users/by_username?url=ashraful',
    )
  })
})

describe('DEV article handler configuration', () => {
  it('reads the public username and forwards only the route slug', () => {
    const handler = readFileSync(new URL('../../server/api/devto/articles/[slug].get.ts', import.meta.url), 'utf8')

    expect(handler).toContain('config.public.devToUsername')
    expect(handler).toContain("getRouterParam(event, 'slug')")
    expect(handler).toContain("getDevtoArticle(\n    config.public.devToUsername,\n    getRouterParam(event, 'slug'),\n  )")
    expect(handler).not.toContain('config.devToApiKey')
  })

  it('forwards the page query to the owner article client', () => {
    const handler = readFileSync(new URL('../../server/api/devto/articles/index.get.ts', import.meta.url), 'utf8')

    expect(handler).toContain('getQuery(event).page')
    expect(handler).toContain('getDevtoArticles(config.devToApiKey,')
  })

  it('forwards the tag route and page query to the public tag client', () => {
    const handler = readFileSync(new URL('../../server/api/devto/tags/[tag].get.ts', import.meta.url), 'utf8')

    expect(handler).toContain("getRouterParam(event, 'tag')")
    expect(handler).toContain('config.public.devToUsername')
    expect(handler).toContain('getQuery(event).page')
  })

  it('keeps follower requests server-side with the private API key', () => {
    const handler = readFileSync(new URL('../../server/api/devto/followers.get.ts', import.meta.url), 'utf8')

    expect(handler).toContain('getDevtoFollowers(config.devToApiKey)')
    expect(handler).not.toContain('config.public')
  })
})

describe('DEV server client comment requests', () => {
  it('fetches the article then its threaded comments publicly', async () => {
    const comments = [{
      id_code: 'c1',
      body_html: '<p>Nice post</p>',
      created_at: '2026-01-02T00:00:00Z',
      user: { name: 'Jane', username: 'jane', profile_image: 'https://example.com/jane.jpg' },
      children: [],
    }]
    vi.stubGlobal('$fetch', fetchMock
      .mockResolvedValueOnce({ id: 42 })
      .mockResolvedValueOnce(comments))

    await expect(getDevtoComments('ashraful', 'my-article')).resolves.toEqual(comments)
    expect(fetchMock).toHaveBeenNthCalledWith(1, 'https://dev.to/api/articles/ashraful/my-article')
    expect(fetchMock).toHaveBeenNthCalledWith(2, 'https://dev.to/api/comments?a_id=42')
  })

  it('rejects an invalid slug before calling DEV', async () => {
    await expect(getDevtoComments('ashraful', '../x')).rejects.toMatchObject({
      statusCode: 400,
      statusMessage: 'Article slug is invalid',
    })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('sanitizes upstream failures while loading comments', async () => {
    vi.stubGlobal('$fetch', fetchMock
      .mockResolvedValueOnce({ id: 42 })
      .mockRejectedValue(new Error('server-secret')))

    await expect(getDevtoComments('ashraful', 'my-article')).rejects.toMatchObject({
      statusCode: 502,
      statusMessage: 'DEV request failed',
    })
  })
})

const summary = (id: number, slug: string, tags: string[], reactions = 0, publishedAt = '2026-01-01T00:00:00Z', comments = 0) => ({
  id,
  title: `Article ${id}`,
  slug,
  description: '',
  cover_image: null,
  social_image: null,
  published_at: publishedAt,
  reading_time_minutes: 1,
  positive_reactions_count: reactions,
  comments_count: comments,
  tag_list: tags,
  path: `/article-${id}`,
  url: `https://dev.to/ashraful/${slug}`,
})

describe('DEV related articles', () => {
  it('ranks by overlapping tags, excludes current, dedupes, and limits to 3', () => {
    const current = summary(1, 'current', ['vue', 'nuxt'])
    const candidates = [
      summary(1, 'current', ['vue', 'nuxt'], 999),
      summary(2, 'one-tag-popular', ['vue'], 500),
      summary(3, 'two-tags-low', ['vue', 'nuxt'], 1),
      summary(4, 'two-tags-high', ['nuxt', 'vue'], 50),
      summary(4, 'two-tags-high', ['nuxt', 'vue'], 50),
      summary(5, 'two-tags-recent', ['vue', 'nuxt'], 1, '2026-02-01T00:00:00Z'),
      summary(6, 'two-tags-old', ['vue', 'nuxt'], 1, '2025-12-01T00:00:00Z'),
    ]

    expect(rankRelatedArticles(current, candidates).map(a => a.id)).toEqual([4, 5, 3])
  })

  it('fetches a single tag feed and returns ranked related articles', async () => {
    const authorArticles = [
      summary(1, 'current', ['vue', 'nuxt'], 100),
      summary(2, 'related-two', ['vue', 'nuxt'], 10),
      summary(3, 'related-one', ['vue'], 5),
    ]
    vi.stubGlobal('$fetch', fetchMock
      .mockResolvedValueOnce({ id: 1, slug: 'current', tag_list: ['vue', 'nuxt'] })
      .mockResolvedValueOnce(authorArticles)
      .mockResolvedValueOnce([
        summary(2, 'related-two', ['vue', 'nuxt'], 10),
        summary(1, 'current', ['vue', 'nuxt'], 100),
        summary(3, 'related-one', ['vue'], 5),
      ]))

    const result = await getDevtoRelatedArticles('ashraful', 'current')

    expect(fetchMock).toHaveBeenNthCalledWith(1, 'https://dev.to/api/articles/ashraful/current')
    expect(fetchMock).toHaveBeenNthCalledWith(2, 'https://dev.to/api/articles?username=ashraful&per_page=200')
    expect(fetchMock).toHaveBeenNthCalledWith(
      3,
      'https://dev.to/api/articles?tags=vue%2Cnuxt&per_page=30',
    )
    expect(result.map(a => a.id)).toEqual([2, 3])
  })

  it('falls back to the author other articles when tags are missing', async () => {
    vi.stubGlobal('$fetch', fetchMock
      .mockResolvedValueOnce({ id: 1, slug: 'current', tag_list: '' })
      .mockResolvedValueOnce([
        summary(1, 'current', [], 0, '2026-03-01T00:00:00Z'),
        summary(2, 'older', [], 0, '2026-01-01T00:00:00Z'),
        summary(3, 'newest', [], 0, '2026-02-01T00:00:00Z'),
        summary(4, 'oldest', [], 0, '2025-12-01T00:00:00Z'),
      ]))

    const result = await getDevtoRelatedArticles('ashraful', 'current')

    expect(fetchMock).toHaveBeenNthCalledWith(1, 'https://dev.to/api/articles/ashraful/current')
    expect(fetchMock).toHaveBeenNthCalledWith(2, 'https://dev.to/api/articles?username=ashraful&per_page=200')
    expect(result.map(a => a.id)).toEqual([3, 2, 4])
  })

  it('falls back to the author other articles when the tag feed has no usable matches', async () => {
    vi.stubGlobal('$fetch', fetchMock
      .mockResolvedValueOnce({ id: 1, slug: 'current', tag_list: ['vue'] })
      .mockResolvedValueOnce([summary(1, 'current', []), summary(2, 'other', [])])
      .mockResolvedValueOnce([summary(1, 'current', ['vue'])]))

    const result = await getDevtoRelatedArticles('ashraful', 'current')

    expect(result.map(a => a.id)).toEqual([2])
  })

  it('excludes related candidates from other DEV authors', async () => {
    const authorArticles = [
      summary(1, 'current', ['vue'], 10),
      summary(2, 'own-related', ['vue'], 1),
    ]
    vi.stubGlobal('$fetch', fetchMock.mockImplementation(async (url: string) => {
      if (url === 'https://dev.to/api/articles/ashraful/current') {
        return { id: 1, slug: 'current', tag_list: ['vue'] }
      }
      if (url === 'https://dev.to/api/articles?username=ashraful&per_page=200') {
        return authorArticles
      }
      if (url === 'https://dev.to/api/articles?tags=vue&per_page=30') {
        return [
          summary(9, 'foreign-article', ['vue'], 500),
          ...authorArticles,
        ]
      }
      throw new Error(`Unexpected fetch: ${url}`)
    }))

    const result = await getDevtoRelatedArticles('ashraful', 'current')

    expect(result.map(a => a.id)).toEqual([2])
  })

  it('ignores malformed author entries when falling back to author articles', async () => {
    vi.stubGlobal('$fetch', fetchMock
      .mockResolvedValueOnce({ id: 1, slug: 'current', tag_list: '' })
      .mockResolvedValueOnce([
        summary(1, 'current', []),
        { slug: 'malformed-entry' },
        summary(2, 'valid-other', []),
      ]))

    const result = await getDevtoRelatedArticles('ashraful', 'current')

    expect(result.map(a => a.id)).toEqual([2])
  })

  it('sanitizes upstream failures while loading related articles', async () => {
    vi.stubGlobal('$fetch', fetchMock.mockRejectedValue(new Error('server-secret')))

    await expect(getDevtoRelatedArticles('ashraful', 'current')).rejects.toMatchObject({
      statusCode: 502,
      statusMessage: 'DEV request failed',
    })
  })
})

describe('DEV article engagement', () => {
  it('returns fresh counts from the author article list', async () => {
    vi.stubGlobal('$fetch', fetchMock
      .mockResolvedValueOnce({ id: 1, slug: 'current', positive_reactions_count: 0, comments_count: 0 })
      .mockResolvedValueOnce([
        summary(1, 'current', [], 12, '2026-01-01T00:00:00Z', 3),
      ]))

    await expect(getDevtoArticleEngagement('ashraful', 'current')).resolves.toEqual({
      positive_reactions_count: 12,
      comments_count: 3,
    })
    expect(fetchMock).toHaveBeenNthCalledWith(1, 'https://dev.to/api/articles/ashraful/current')
    expect(fetchMock).toHaveBeenNthCalledWith(2, 'https://dev.to/api/articles?username=ashraful&per_page=200')
  })

  it('falls back to the cached article counts when the list misses the article', async () => {
    vi.stubGlobal('$fetch', fetchMock
      .mockResolvedValueOnce({ id: 1, slug: 'current', positive_reactions_count: 4, comments_count: 2 })
      .mockResolvedValueOnce([summary(2, 'other', [], 9, '2026-01-01T00:00:00Z', 5)]))

    await expect(getDevtoArticleEngagement('ashraful', 'current')).resolves.toEqual({
      positive_reactions_count: 4,
      comments_count: 2,
    })
  })
})

describe('DEV article page aggregate', () => {
  it('returns the article with comments, related articles, and engagement from one call', async () => {
    const article = {
      id: 1,
      slug: 'current',
      title: 'Current',
      tag_list: ['vue'],
      positive_reactions_count: 0,
      comments_count: 0,
    }
    const comments = [{
      id_code: 'c1',
      body_html: '<p>Hi</p>',
      created_at: '2026-01-01T00:00:00Z',
      user: { name: 'Jane', username: 'jane', profile_image: null },
    }]
    const authorArticles = [
      summary(1, 'current', ['vue'], 5, '2026-01-01T00:00:00Z', 2),
      summary(2, 'related', ['vue'], 5, '2026-02-01T00:00:00Z', 2),
    ]
    vi.stubGlobal('$fetch', fetchMock.mockImplementation(async (url: string) => {
      if (url === 'https://dev.to/api/articles/ashraful/current') return article
      if (url === 'https://dev.to/api/comments?a_id=1') return comments
      if (url === 'https://dev.to/api/articles?username=ashraful&per_page=200') return authorArticles
      if (url === 'https://dev.to/api/articles?tags=vue&per_page=30') return authorArticles
      throw new Error(`Unexpected fetch: ${url}`)
    }))

    const result = await getDevtoArticlePage('ashraful', 'current')

    expect(result.article.id).toBe(1)
    expect(result.comments).toEqual(comments)
    expect(result.related?.map(a => a.id)).toEqual([2])
    expect(result.engagement).toEqual({ positive_reactions_count: 5, comments_count: 2 })
    expect(result.errors).toEqual({ comments: false, related: false, engagement: false })
  })

  it('isolates a comments failure from the article and other sections', async () => {
    const article = {
      id: 1,
      slug: 'current',
      title: 'Current',
      tag_list: ['vue'],
      positive_reactions_count: 3,
      comments_count: 1,
    }
    vi.stubGlobal('$fetch', fetchMock.mockImplementation(async (url: string) => {
      if (url === 'https://dev.to/api/articles/ashraful/current') return article
      if (url === 'https://dev.to/api/comments?a_id=1') throw new Error('rate limited')
      if (url === 'https://dev.to/api/articles?username=ashraful&per_page=200') return [
        summary(1, 'current', ['vue'], 3, '2026-01-01T00:00:00Z', 1),
      ]
      if (url === 'https://dev.to/api/articles?tags=vue&per_page=30') return []
      throw new Error(`Unexpected fetch: ${url}`)
    }))

    const result = await getDevtoArticlePage('ashraful', 'current')

    expect(result.article.slug).toBe('current')
    expect(result.comments).toBeNull()
    expect(result.errors.comments).toBe(true)
    expect(result.related).toEqual([])
    expect(result.errors.related).toBe(false)
  })
})

describe('DEV article engagement handler configuration', () => {
  it('exposes all author articles through a public username-scoped route', () => {
    const handler = readFileSync(
      new URL('../../server/api/devto/articles/all.get.ts', import.meta.url),
      'utf8',
    )

    expect(handler).toContain('config.public.devToUsername')
    expect(handler).toContain('getDevtoAllArticles(')
    expect(handler).not.toContain('devToApiKey')
  })

  it('keeps comment, related, and engagement handlers public and username-scoped', () => {
    const comments = readFileSync(
      new URL('../../server/api/devto/articles/[slug]/comments.get.ts', import.meta.url),
      'utf8',
    )
    const related = readFileSync(
      new URL('../../server/api/devto/articles/[slug]/related.get.ts', import.meta.url),
      'utf8',
    )
    const engagement = readFileSync(
      new URL('../../server/api/devto/articles/[slug]/engagement.get.ts', import.meta.url),
      'utf8',
    )
    const page = readFileSync(
      new URL('../../server/api/devto/articles/[slug]/page.get.ts', import.meta.url),
      'utf8',
    )

    for (const handler of [comments, related, engagement, page]) {
      expect(handler).toContain("getRouterParam(event, 'slug')")
      expect(handler).toContain('config.public.devToUsername')
      expect(handler).not.toContain('devToApiKey')
    }
    expect(comments).toContain('getDevtoComments(')
    expect(related).toContain('getDevtoRelatedArticles(')
    expect(engagement).toContain('getDevtoArticleEngagement(')
    expect(page).toContain('getDevtoArticlePage(')
  })
})

describe('Docker runtime configuration', () => {
  it('maps the DEV API key to Nuxt runtime config', () => {
    const compose = readFileSync(new URL('../../docker-compose.yml', import.meta.url), 'utf8')

    expect(compose).toContain('NUXT_DEV_TO_API_KEY: ${DEV_TO_API_KEY}')
  })
})
