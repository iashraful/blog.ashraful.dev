import { getRouterParam } from 'h3'
import { getDevtoArticlePage } from '../../../../utils/devto'

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig(event)
  return await getDevtoArticlePage(
    config.public.devToUsername,
    getRouterParam(event, 'slug'),
  )
})
