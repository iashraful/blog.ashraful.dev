import { createError } from 'h3'
import type {
  DevtoArticle,
  DevtoArticleEngagement,
  DevtoArticlePage,
  DevtoArticleSummary,
  DevtoComment,
  DevtoFollower,
  DevtoUser,
} from '../../shared/types/devto'
import {
  getAboutTtlMs,
  getArticleTtlMs,
  getArticlesTtlMs,
  getCommentsTtlMs,
  withDevtoFsCache,
} from './devtoCache'

const DEV_API_BASE = 'https://dev.to/api'
const ARTICLES_PER_PAGE = 12
const FOLLOWERS_PER_PAGE = 1000

function requireApiKey(apiKey: unknown): string {
  if (typeof apiKey !== 'string' || apiKey.trim().length === 0) {
    throw createError({
      statusCode: 500,
      statusMessage: 'DEV API is not configured',
    })
  }

  return apiKey.trim()
}

function requireUsername(username: unknown): string {
  if (typeof username !== 'string' || username.trim().length === 0) {
    throw createError({
      statusCode: 500,
      statusMessage: 'DEV username is not configured',
    })
  }

  return username.trim()
}

function requireSlug(slug: unknown): string {
  if (typeof slug !== 'string' || slug.trim().length === 0) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Article slug is required',
    })
  }

  const articleSlug = slug
  if (!/^-?[a-z0-9]+(?:-[a-z0-9]+)*$/.test(articleSlug)) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Article slug is invalid',
    })
  }

  return articleSlug
}

function requirePage(page: unknown): number {
  if (typeof page !== 'number' && typeof page !== 'string') {
    throw createError({ statusCode: 400, statusMessage: 'Article page is invalid' })
  }

  const normalized = String(page).trim()
  if (!/^[1-9]\d*$/.test(normalized)) {
    throw createError({ statusCode: 400, statusMessage: 'Article page is invalid' })
  }

  return Number(normalized)
}

function requireTag(tag: unknown): string {
  if (typeof tag !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/i.test(tag.trim())) {
    throw createError({ statusCode: 404, statusMessage: 'Tag not found' })
  }

  return tag.trim()
}

function getUpstreamStatus(error: unknown): number | undefined {
  if (typeof error !== 'object' || error === null) return undefined

  const candidate = error as {
    statusCode?: unknown
    response?: { status?: unknown }
  }

  if (typeof candidate.statusCode === 'number') return candidate.statusCode
  if (typeof candidate.response?.status === 'number') return candidate.response.status
  return undefined
}

function throwUpstreamError(error: unknown, notFoundMessage?: string): never {
  const statusCode = getUpstreamStatus(error)

  if (statusCode === 404 && notFoundMessage) {
    throw createError({ statusCode: 404, statusMessage: notFoundMessage })
  }

  throw createError({
    statusCode: statusCode && statusCode >= 400 && statusCode < 600
      ? statusCode
      : 502,
    statusMessage: 'DEV request failed',
  })
}

async function fetchDevto<T>(
  path: string,
  options?: { apiKey?: unknown, notFoundMessage?: string },
): Promise<T> {
  try {
    if (options?.apiKey !== undefined) {
      return await $fetch<T>(`${DEV_API_BASE}${path}`, {
        headers: { 'api-key': requireApiKey(options.apiKey) },
      })
    }

    return await $fetch<T>(`${DEV_API_BASE}${path}`)
  }
  catch (error) {
    throwUpstreamError(error, options?.notFoundMessage)
  }
}

export async function getDevtoUser(username: unknown): Promise<DevtoUser> {
  const configuredUsername = requireUsername(username)
  return await withDevtoFsCache(
    `user_${configuredUsername}`,
    () => fetchDevto<DevtoUser>(
      `/users/by_username?url=${encodeURIComponent(configuredUsername)}`,
    ),
    { ttlMs: getAboutTtlMs() },
  )
}

export async function getDevtoFollowers(apiKey: unknown): Promise<DevtoFollower[]> {
  const configuredApiKey = requireApiKey(apiKey)
  return await withDevtoFsCache(
    'followers',
    async () => {
      const followers: DevtoFollower[] = []
      for (let page = 1; ; page++) {
        const currentPage = await fetchDevto<DevtoFollower[]>(
          `/followers/users?page=${page}&per_page=${FOLLOWERS_PER_PAGE}&sort=-created_at`,
          { apiKey: configuredApiKey },
        )
        followers.push(...currentPage)

        if (currentPage.length < FOLLOWERS_PER_PAGE) return followers
      }
    },
    { ttlMs: getAboutTtlMs() },
  )
}

export async function getDevtoArticles(
  apiKey: unknown,
  page: unknown,
): Promise<DevtoArticleSummary[]> {
  requireApiKey(apiKey)
  const configuredPage = requirePage(page)
  return await withDevtoFsCache(
    `articles_me_page_${configuredPage}`,
    () => fetchDevto<DevtoArticleSummary[]>(
      `/articles/me/published?page=${configuredPage}&per_page=${ARTICLES_PER_PAGE}`,
      { apiKey },
    ),
    { ttlMs: getArticlesTtlMs() },
  )
}

export async function getDevtoArticlesByTag(
  username: unknown,
  tag: unknown,
  page: unknown,
): Promise<DevtoArticleSummary[]> {
  const configuredUsername = requireUsername(username)
  const configuredTag = requireTag(tag)
  const configuredPage = requirePage(page)

  return await withDevtoFsCache(
    `articles_tag_${configuredUsername}_${configuredTag}_page_${configuredPage}`,
    () => fetchDevto<DevtoArticleSummary[]>(
      `/articles?username=${encodeURIComponent(configuredUsername)}&tag=${encodeURIComponent(configuredTag)}&page=${configuredPage}&per_page=${ARTICLES_PER_PAGE}`,
    ),
    { ttlMs: getArticlesTtlMs() },
  )
}

export async function getDevtoArticle(
  username: unknown,
  slug: unknown,
): Promise<DevtoArticle> {
  const configuredUsername = requireUsername(username)
  const articleSlug = requireSlug(slug)

  return await withDevtoFsCache(
    `article_${configuredUsername}_${articleSlug}`,
    () => fetchDevto<DevtoArticle>(
      `/articles/${encodeURIComponent(configuredUsername)}/${encodeURIComponent(articleSlug)}`,
      { notFoundMessage: 'Article not found' },
    ),
    { ttlMs: getArticleTtlMs() },
  )
}

export async function getDevtoAllArticles(
  username: unknown,
): Promise<DevtoArticleSummary[]> {
  const configuredUsername = requireUsername(username)
  return await withDevtoFsCache(
    `articles_all_${configuredUsername}`,
    () => fetchDevto<DevtoArticleSummary[]>(
      `/articles?username=${encodeURIComponent(configuredUsername)}&per_page=200`,
    ),
    { ttlMs: getArticlesTtlMs() },
  )
}

export async function getDevtoComments(
  username: unknown,
  slug: unknown,
): Promise<DevtoComment[]> {
  const configuredUsername = requireUsername(username)
  const articleSlug = requireSlug(slug)

  return await withDevtoFsCache(
    `comments_${configuredUsername}_${articleSlug}`,
    async () => {
      const article = await getDevtoArticle(configuredUsername, articleSlug)
      const comments = await fetchDevto<DevtoComment[]>(`/comments?a_id=${article.id}`)
      return Array.isArray(comments) ? comments : []
    },
    { ttlMs: getCommentsTtlMs() },
  )
}

function normalizeServerTags(tags: string | string[] | undefined): string[] {
  const list = Array.isArray(tags) ? tags : typeof tags === 'string' ? tags.split(',') : []
  return list.map(tag => tag.trim().toLowerCase()).filter(Boolean)
}

export function rankRelatedArticles(
  current: Pick<DevtoArticleSummary, 'id' | 'slug' | 'tag_list'>,
  candidates: DevtoArticleSummary[],
  limit = 3,
): DevtoArticleSummary[] {
  const currentTags = new Set(normalizeServerTags(current.tag_list))
  if (currentTags.size === 0) return []

  const seen = new Set<number>()
  const ranked: Array<{ article: DevtoArticleSummary; overlap: number }> = []

  for (const candidate of candidates) {
    if (candidate.id === current.id || candidate.slug === current.slug) continue
    if (seen.has(candidate.id)) continue
    seen.add(candidate.id)

    const overlap = normalizeServerTags(candidate.tag_list)
      .filter(tag => currentTags.has(tag))
      .length
    if (overlap > 0) ranked.push({ article: candidate, overlap })
  }

  return ranked
    .sort((a, b) =>
      b.overlap - a.overlap
      || b.article.positive_reactions_count - a.article.positive_reactions_count
      || new Date(b.article.published_at).getTime() - new Date(a.article.published_at).getTime())
    .slice(0, limit)
    .map(entry => entry.article)
}

export async function getDevtoArticleEngagement(
  username: unknown,
  slug: unknown,
): Promise<DevtoArticleEngagement> {
  const configuredUsername = requireUsername(username)
  const articleSlug = requireSlug(slug)

  return await withDevtoFsCache(
    `engagement_${configuredUsername}_${articleSlug}`,
    async () => {
      const article = await getDevtoArticle(configuredUsername, articleSlug)
      const articles = await getDevtoAllArticles(configuredUsername)
      const fresh = articles.find(
        candidate => candidate.slug === articleSlug || candidate.id === article.id,
      )

      return {
        positive_reactions_count: fresh?.positive_reactions_count ?? article.positive_reactions_count,
        comments_count: fresh?.comments_count ?? article.comments_count,
      }
    },
    { ttlMs: getArticlesTtlMs() },
  )
}

export async function getDevtoRelatedArticles(
  username: unknown,
  slug: unknown,
): Promise<DevtoArticleSummary[]> {
  const configuredUsername = requireUsername(username)
  const articleSlug = requireSlug(slug)

  return await withDevtoFsCache(
    `related_${configuredUsername}_${articleSlug}`,
    async () => {
      const article = await getDevtoArticle(configuredUsername, articleSlug)
      const authorArticles = await getDevtoAllArticles(configuredUsername)
      const tags = normalizeServerTags(article.tag_list)

      if (tags.length > 0) {
        const ownIds = new Set(authorArticles.map(other => other.id))
        const ownSlugs = new Set(authorArticles.map(other => other.slug))
        const candidates = await fetchDevto<DevtoArticleSummary[]>(
          `/articles?tags=${encodeURIComponent(tags.join(','))}&per_page=30`,
        )
        const ownCandidates = candidates.filter(candidate =>
          ownIds.has(candidate.id) || ownSlugs.has(candidate.slug),
        )
        const ranked = rankRelatedArticles(article, ownCandidates)
        if (ranked.length > 0) return ranked
      }

      return authorArticles
        .filter(other =>
          other.id !== article.id
          && other.slug !== articleSlug
          && Boolean(other.title)
          && Boolean(other.slug),
        )
        .sort((a, b) => new Date(b.published_at).getTime() - new Date(a.published_at).getTime())
        .slice(0, 3)
    },
    { ttlMs: getArticlesTtlMs() },
  )
}

export async function getDevtoArticlePage(
  username: unknown,
  slug: unknown,
): Promise<DevtoArticlePage> {
  const configuredUsername = requireUsername(username)
  const articleSlug = requireSlug(slug)

  const [articleResult, commentsResult, relatedResult, engagementResult] = await Promise.allSettled([
    getDevtoArticle(configuredUsername, articleSlug),
    getDevtoComments(configuredUsername, articleSlug),
    getDevtoRelatedArticles(configuredUsername, articleSlug),
    getDevtoArticleEngagement(configuredUsername, articleSlug),
  ])

  if (articleResult.status === 'rejected') {
    throw articleResult.reason
  }

  return {
    article: articleResult.value,
    comments: commentsResult.status === 'fulfilled' ? commentsResult.value : null,
    related: relatedResult.status === 'fulfilled' ? relatedResult.value : null,
    engagement: engagementResult.status === 'fulfilled' ? engagementResult.value : null,
    errors: {
      comments: commentsResult.status === 'rejected',
      related: relatedResult.status === 'rejected',
      engagement: engagementResult.status === 'rejected',
    },
  }
}
