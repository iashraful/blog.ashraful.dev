import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const source = (path: string) =>
  readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8')

describe('editorial homepage surfaces', () => {
  it('keeps the homepage data contracts and editorial content cues', () => {
    const homepage = source('pages/index.vue')

    expect(homepage).toContain("useAsyncData('devto-user'")
    expect(homepage).toContain("useAsyncData('devto-articles'")
    expect(homepage).toContain('Latest writing')
    expect(homepage).not.toContain('FIELD NOTES')
    expect(homepage).toContain('Latest writing')
    expect(homepage).toContain('articleCount')
  })

  it('uses readable secondary text and a comfortable latest-writing target', () => {
    const homepage = source('pages/index.vue')

    expect(homepage).toContain('text-ink/80 dark:text-paper/80')
    expect(homepage).toContain('min-h-11')
    expect(homepage).toContain('py-2')
    expect(homepage).not.toContain('text-ink/60 dark:text-paper/60')
  })

  it('keeps accent text readable in both themes and makes coral decorative', () => {
    const homepage = source('pages/index.vue')
    const config = source('tailwind.config.js')

    expect(config).toContain("DEFAULT: '#4338ca'")
    expect(config).toContain("hover: '#3730a3'")
    expect(homepage).toContain('dark:text-indigo-300')
    expect(homepage).toContain('border-coral')
    expect(homepage).toContain('text-accent')
    expect(homepage).not.toContain('text-coral">The archive')
  })
})

describe('article terminology', () => {
  it('uses direct article labels instead of field-notes branding', () => {
    for (const path of ['components/AppHeader.vue', 'pages/index.vue', 'pages/article/[slug].vue']) {
      expect(source(path)).not.toContain('FIELD NOTES')
      expect(source(path)).not.toContain('field notes')
    }
  })
})

describe('article search page', () => {
  it('uses the query parameter, shared matcher, and article cards', () => {
    const search = source('pages/search.vue')

    expect(search).toContain("String(route.query.q || '').trim()")
    expect(search).toContain('getAllArticles')
    expect(search).not.toContain('getArticles(')
    expect(search).toContain('filterArticles(articles.value || [], query.value)')
    expect(search).toContain('v-for="article in filteredArticles"')
    expect(search).toContain('<ArticleCard')
  })

  it('shows explicit empty, no-match, and request-error states', () => {
    const search = source('pages/search.vue')

    expect(search).toContain('No articles yet. Check back soon.')
    expect(search).toContain('No articles match "{{ query }}".')
    expect(search).toContain("Couldn't load articles. Please try again.")
  })
})

describe('editorial navigation feedback', () => {
  it('mounts the global navigation indicator before the layout', () => {
    const app = source('app.vue')

    expect(app).toContain('<NuxtLoadingIndicator')
    expect(app.indexOf('<NuxtLoadingIndicator')).toBeLessThan(app.indexOf('<NuxtLayout'))
  })

  it('configures the editorial page transition', () => {
    const config = source('nuxt.config.ts')

    expect(config).toContain("name: 'editorial-page'")
    expect(config).toContain('pageTransition')
  })

  it('defines reduced-motion-safe transition classes', () => {
    const css = source('assets/css/main.css')

    expect(css).toContain('.editorial-page-enter-active')
    expect(css).toContain('.editorial-page-leave-active')
    expect(css).toContain('prefers-reduced-motion: reduce')
  })

  it('adds a subtle blur to navigation transition states', () => {
    const css = source('assets/css/main.css')

    expect(css).toContain('filter: blur(2px)')
    expect(css).toContain('filter: blur(0)')
  })

  it('places the loading indicator beneath the responsive masthead', () => {
    const css = source('assets/css/main.css')

    expect(css).toContain('.nuxt-loading-indicator')
    expect(css).toContain('top: 4.75rem')
    expect(css).toContain('@media (min-width: 640px)')
    expect(css).toContain('top: 5.25rem')
    expect(css).toContain('z-index: 40')
  })
})

describe('editorial accent treatments', () => {
  it('keeps prose links readable on dark surfaces', () => {
    const css = source('assets/css/main.css')

    expect(css).toContain('text-accent')
    expect(css).toContain('dark:text-indigo-300')
    expect(css).toContain('dark:hover:text-indigo-200')
  })

  it('applies dark accent text treatment to readable accent labels', () => {
    for (const path of ['pages/about.vue', 'pages/article/[slug].vue', 'error.vue']) {
      expect(source(path)).toContain('dark:text-indigo-300')
    }
  })

  it('keeps dark focus indicators and header hover text readable', () => {
    const css = source('assets/css/main.css')
    const header = source('components/AppHeader.vue')
    const error = source('error.vue')

    expect(css).toContain('.dark :focus-visible')
    expect(css).toContain('outline-indigo-300')
    expect(header).toContain('dark:group-hover:text-indigo-300')
    expect(header).toContain('dark:focus-visible:outline-indigo-300')
    expect(error).toContain('text-accent dark:text-indigo-300')
  })

  it('makes active navigation text override inactive colors', () => {
    const header = source('components/AppHeader.vue')

    expect(header).toContain('exact-active-class="bg-ink !text-paper dark:bg-paper dark:!text-ink"')
    expect(header).toContain('active-class="bg-ink !text-paper dark:bg-paper dark:!text-ink"')
  })
})

describe('editorial article card surface', () => {
  it('keeps article routing and metadata icon contracts', () => {
    const card = source('components/ArticleCard.vue')
    const homepage = source('pages/index.vue')

    expect(card).toContain(':to="`/article/${encodeURIComponent(article.slug)}`"')
    expect(homepage).toContain(':key="article.id"')
    expect(card).toContain('name="calendar"')
    expect(card).toContain('name="clock"')
  })

  it('uses readable tag, description, and metadata contrast', () => {
    const card = source('components/ArticleCard.vue')

    expect(card).toContain('text-ink/80 dark:text-paper/80')
    expect(card).toContain('text-ink/75 dark:text-paper/75')
    expect(card).not.toContain('text-ink/55 dark:text-paper/55')
    expect(card).not.toContain('text-ink/65 dark:text-paper/65')
  })

  it('shows public reaction and comment counts', () => {
    const card = source('components/ArticleCard.vue')

    expect(card).toContain('article.positive_reactions_count')
    expect(card).toContain('article.comments_count')
  })

  it('links each card tag to its encoded archive outside the article route link', () => {
    const card = source('components/ArticleCard.vue')

    expect(card).toContain('<article')
    expect(card).toContain(':to="`/article/${encodeURIComponent(article.slug)}`"')
    expect(card).toContain(':to="`/tags/${encodeURIComponent(tag)}`"')
  })
})

describe('homepage pagination', () => {
  it('appends older articles through a Load more control', () => {
    const homepage = source('pages/index.vue')

    expect(homepage).toContain('appendArticlePage')
    expect(homepage).toContain('hasNextPage')
    expect(homepage).toContain('loadMore')
    expect(homepage).toContain('Load more')
    expect(homepage).toContain('Loading more articles')
  })
})

describe('tag archive page', () => {
  it('loads the route tag with the dedicated API client and article cards', () => {
    const archive = source('pages/tags/[tag].vue')

    expect(archive).toContain('route.params.tag')
    expect(archive).toContain('decodeURIComponent')
    expect(archive).toContain('getArticlesByTag')
    expect(archive).toContain('v-for="article in articles"')
    expect(archive).toContain('<ArticleCard')
  })

  it('provides tag archive empty, error, and Load more states', () => {
    const archive = source('pages/tags/[tag].vue')

    expect(archive).toContain('No articles use #{{ tag }} yet.')
    expect(archive).toContain("Couldn't load articles. Please try again.")
    expect(archive).toContain('Load more')
    expect(archive).toContain('Back to articles')
  })
})

describe('editorial article reader surface', () => {
  it('preserves article data, URL, and retry contracts', () => {
    const article = source('pages/article/[slug].vue')

    expect(article).toContain('v-html="article.body_html"')
    expect(article).toContain(':href="article.url"')
    expect(article).toContain('@retry="refresh()"')
    expect(article).toContain('route.params.slug')
    expect(article).toContain('getArticlePage')
  })

  it('uses paper-based dark contrast and editorial loading surfaces', () => {
    const article = source('pages/article/[slug].vue')

    expect(article).toContain('text-ink/75 dark:text-paper/75')
    expect(article).not.toContain('bg-slate-100')
    expect(article).not.toContain('dark:bg-slate-700')
    expect(article).toContain('bg-stone/50 dark:bg-white/10')
  })

  it('makes the back link readable and comfortable to tap', () => {
    const article = source('pages/article/[slug].vue')

    expect(article).toContain('text-ink/80 dark:text-paper/80')
    expect(article).toContain('min-h-11')
    expect(article).toContain('py-2')
  })

  it('shows refreshed public reaction and comment counts in article metadata', () => {
    const article = source('pages/article/[slug].vue')

    expect(article).toContain('page.value?.engagement?.positive_reactions_count')
    expect(article).toContain('article.value?.positive_reactions_count')
    expect(article).toContain('article.value?.comments_count')
    expect(article).toContain('{{ reactionCount }} reactions')
    expect(article).toContain('{{ displayCommentCount }} comments')
  })

  it('loads the article page aggregate in one request and renders the engagement sections', () => {
    const article = source('pages/article/[slug].vue')

    expect(article).toContain('getArticlePage')
    expect(article).not.toContain('getComments(')
    expect(article).not.toContain('getRelatedArticles(')
    expect(article).not.toContain('getArticleEngagement(')
    expect(article).toContain('resolveCommentCount')
    expect(article).toContain('<ArticleReactions')
    expect(article).toContain('<RelatedArticles')
    expect(article).toContain('<ArticleComments')
    expect(article).toContain(':reactions="reactionCount"')
    expect(article).toContain(':comment-count="displayCommentCount"')
    expect(article).toContain(':url="article.url"')
    expect(article).toContain('name="heart"')
    expect(article).toContain('@retry="refresh()"')
  })

  it('hides embedded maximize controls only inside article prose', () => {
    const css = source('assets/css/main.css')

    expect(css).toContain('.prose-devto .highlight__panel-action.js-fullscreen-code-action')
    expect(css).toContain('display: none;')
  })
})

describe('editorial about surface', () => {
  it('preserves conditional profile links and icon-led identity cues', () => {
    const about = source('pages/about.vue')

    expect(about).toContain('v-if="user.github_username"')
    expect(about).toContain('v-if="user.twitter_username"')
    expect(about).toContain('v-if="user.website_url"')
    expect(about).toContain('name="devto"')
    expect(about).toContain('name="github"')
    expect(about).toContain('name="twitter"')
    expect(about).toContain('name="globe"')
    expect(about).toContain('name="location"')
  })

  it('uses paper-based dark contrast and editorial loading surfaces', () => {
    const about = source('pages/about.vue')

    expect(about).toContain('text-ink/75 dark:text-paper/75')
    expect(about).not.toContain('bg-slate-100')
    expect(about).not.toContain('dark:bg-slate-700')
    expect(about).toContain('bg-stone/50 dark:bg-white/10')
  })

  it('uses readable secondary profile text and link labels', () => {
    const about = source('pages/about.vue')

    expect(about).toContain('text-ink/75 dark:text-paper/75')
    expect(about).toContain('text-ink/75 dark:text-paper/75')
    expect(about).not.toContain('text-ink/60 dark:text-paper/60')
  })

  it('places a count-first follower section after profile links', () => {
    const about = source('pages/about.vue')

    expect(about).toContain('getFollowers')
    expect(about).toContain('followers.length')
    expect(about).toContain('showFollowers')
    expect(about).toContain('Show followers')
    expect(about).toContain('Hide followers')
    expect(about).toContain('v-else-if="showFollowers && followers"')
    expect(about).toContain('max-h-96')
    expect(about).toContain('overflow-y-auto')
    expect(about).toContain('v-for="follower in followers"')
    expect(about).toContain(':href="`https://dev.to${follower.path}`"')
    expect(about).toContain("Couldn't load followers.")
    expect(about.indexOf('<!-- Links -->')).toBeLessThan(about.indexOf('<h2 class="text-3xl">Followers</h2>'))
  })
})

describe('article reactions callout', () => {
  it('renders a read-only reactions summary with correct copy and DEV link', () => {
    const reactions = source('components/ArticleReactions.vue')

    expect(reactions).toContain('name="heart"')
    expect(reactions).toContain('Be the first to react on DEV')
    expect(reactions).toContain('1 developer reacted on DEV')
    expect(reactions).toContain('developers reacted on DEV')
    expect(reactions).toContain('React on DEV')
    expect(reactions).toContain('rel="noopener noreferrer"')
    expect(reactions).toContain('dark:text-indigo-300')
    expect(reactions).not.toContain('<button')
  })
})

describe('related articles section', () => {
  it('renders a three-column article grid with loading, error, and hidden empty states', () => {
    const related = source('components/RelatedArticles.vue')

    expect(related).toContain('v-if="pending || error || articles.length > 0"')
    expect(related).toContain('Related articles')
    expect(related).toContain('<ArticleCard')
    expect(related).toContain(':key="article.id"')
    expect(related).toContain('lg:grid-cols-3')
    expect(related).toContain('<ErrorBanner')
    expect(related).toContain("Couldn't load related articles. Please try again.")
    expect(related).toContain('emit(\'retry\')')
    expect(related).toContain('bg-stone/50 dark:bg-white/10')
  })
})

describe('article comments section', () => {
  it('shows a read-only discussion with capped top-level comments and DEV links', () => {
    const comments = source('components/ArticleComments.vue')

    expect(comments).toContain('const MAX_TOP_LEVEL = 20')
    expect(comments).toContain('props.comments.slice(0, MAX_TOP_LEVEL)')
    expect(comments).toContain('props.comments.length > MAX_TOP_LEVEL')
    expect(comments).toContain('<CommentItem')
    expect(comments).toContain('No comments yet. Start the conversation on DEV.')
    expect(comments).toContain('View all comments on DEV')
    expect(comments).toContain('Join the discussion on DEV')
    expect(comments).toContain('<ErrorBanner')
    expect(comments).toContain("Couldn't load comments. Please try again.")
    expect(comments).toContain('emit(\'retry\')')
    expect(comments).not.toContain('<form')
  })

  it('renders recursive comments defensively with author links and sanitized DEV HTML output', () => {
    const item = source('components/CommentItem.vue')

    expect(item).toContain('comment.body_html')
    expect(item).toContain('<CommentItem')
    expect(item).toContain('comment.children?.length')
    expect(item).toContain('comment.user?.profile_image')
    expect(item).toContain('`https://dev.to/${comment.user?.username ?? \'\'}`')
    expect(item).toContain('rel="noopener noreferrer"')
    expect(item).not.toContain('<button')
  })
})

describe('editorial footer surface', () => {
  it('uses readable copy and a comfortable footer link target', () => {
    const footer = source('components/AppFooter.vue')

    expect(footer).toContain('text-ink/80')
    expect(footer).toContain('dark:text-paper/80')
    expect(footer).toContain('min-h-11')
    expect(footer).toContain('py-2')
  })
})
