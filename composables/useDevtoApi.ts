import type {
  DevtoArticle,
  DevtoArticleEngagement,
  DevtoArticlePage,
  DevtoArticleSummary,
  DevtoComment,
  DevtoFollower,
  DevtoUser,
} from '../shared/types/devto'

export type {
  DevtoArticle,
  DevtoArticleEngagement,
  DevtoArticlePage,
  DevtoArticleSummary,
  DevtoComment,
  DevtoFollower,
  DevtoUser,
} from '../shared/types/devto'

export function useDevtoApi() {
  async function getUser(): Promise<DevtoUser> {
    return await $fetch<DevtoUser>('/api/devto/user')
  }

  async function getArticles(page = 1): Promise<DevtoArticleSummary[]> {
    return await $fetch<DevtoArticleSummary[]>(`/api/devto/articles?page=${page}`)
  }

  async function getArticlesByTag(tag: string, page = 1): Promise<DevtoArticleSummary[]> {
    return await $fetch<DevtoArticleSummary[]>(
      `/api/devto/tags/${encodeURIComponent(tag)}?page=${page}`,
    )
  }

  async function getFollowers(): Promise<DevtoFollower[]> {
    return await $fetch<DevtoFollower[]>('/api/devto/followers')
  }

  async function getArticleBySlug(slug: string): Promise<DevtoArticle> {
    return await $fetch<DevtoArticle>(
      `/api/devto/articles/${encodeURIComponent(slug)}`,
    )
  }

  async function getComments(slug: string): Promise<DevtoComment[]> {
    return await $fetch<DevtoComment[]>(
      `/api/devto/articles/${encodeURIComponent(slug)}/comments`,
    )
  }

  async function getRelatedArticles(slug: string): Promise<DevtoArticleSummary[]> {
    return await $fetch<DevtoArticleSummary[]>(
      `/api/devto/articles/${encodeURIComponent(slug)}/related`,
    )
  }

  async function getArticleEngagement(slug: string): Promise<DevtoArticleEngagement> {
    return await $fetch<DevtoArticleEngagement>(
      `/api/devto/articles/${encodeURIComponent(slug)}/engagement`,
    )
  }

  async function getArticlePage(slug: string): Promise<DevtoArticlePage> {
    return await $fetch<DevtoArticlePage>(
      `/api/devto/articles/${encodeURIComponent(slug)}/page`,
    )
  }

  async function getAllArticles(): Promise<DevtoArticleSummary[]> {
    return await $fetch<DevtoArticleSummary[]>('/api/devto/articles/all')
  }

  function normalizeTags(tags: string | string[]): string[] {
    if (Array.isArray(tags)) return tags
    if (typeof tags === 'string' && tags.length > 0) {
      return tags.split(',').map((tag) => tag.trim()).filter(Boolean)
    }
    return []
  }

  return {
    getUser,
    getArticles,
    getArticlesByTag,
    getFollowers,
    getArticleBySlug,
    getComments,
    getRelatedArticles,
    getArticleEngagement,
    getArticlePage,
    getAllArticles,
    normalizeTags,
  }
}
