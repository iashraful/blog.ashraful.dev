export interface DevtoUser {
  id: number
  name: string
  username: string
  summary: string | null
  profile_image: string
  location: string | null
  website_url: string | null
  joined_at: string
  twitter_username: string | null
  github_username: string | null
}

export interface DevtoArticleSummary {
  id: number
  title: string
  slug: string
  description: string
  cover_image: string | null
  social_image: string | null
  published_at: string
  reading_time_minutes: number
  positive_reactions_count: number
  comments_count: number
  tag_list: string | string[]
  path: string
  url: string
}

export interface DevtoArticle extends DevtoArticleSummary {
  body_html: string
  body_markdown: string
  slug: string
  tags: string | string[]
}

export interface DevtoFollower {
  id: number
  user_id: number
  name: string
  path: string
  profile_image: string
}

export interface DevtoCommentUser {
  name: string
  username: string
  profile_image: string | null
  profile_image_90?: string | null
}

export interface DevtoComment {
  id_code: string
  body_html: string
  created_at: string
  updated_at?: string | null
  user: DevtoCommentUser
  children?: DevtoComment[]
}

export interface DevtoArticleEngagement {
  positive_reactions_count: number
  comments_count: number
}

export interface DevtoArticlePage {
  article: DevtoArticle
  comments: DevtoComment[] | null
  related: DevtoArticleSummary[] | null
  engagement: DevtoArticleEngagement | null
  errors: {
    comments: boolean
    related: boolean
    engagement: boolean
  }
}
