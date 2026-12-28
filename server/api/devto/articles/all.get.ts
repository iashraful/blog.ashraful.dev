import { getDevtoAllArticles } from '../../../utils/devto'

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig(event)
  return await getDevtoAllArticles(config.public.devToUsername)
})
