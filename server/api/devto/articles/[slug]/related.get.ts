import { getRouterParam } from 'h3'
import { getDevtoRelatedArticles } from '../../../../utils/devto'

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig(event)
  return await getDevtoRelatedArticles(
    config.public.devToUsername,
    getRouterParam(event, 'slug'),
  )
})
