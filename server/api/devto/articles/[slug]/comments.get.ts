import { getRouterParam } from 'h3'
import { getDevtoComments } from '../../../../utils/devto'

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig(event)
  return await getDevtoComments(
    config.public.devToUsername,
    getRouterParam(event, 'slug'),
  )
})
