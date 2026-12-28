import { getRouterParam } from 'h3'
import { getDevtoArticleEngagement } from '../../../../utils/devto'

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig(event)
  return await getDevtoArticleEngagement(
    config.public.devToUsername,
    getRouterParam(event, 'slug'),
  )
})
