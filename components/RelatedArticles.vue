<script setup lang="ts">
import type { DevtoArticleSummary } from '~/composables/useDevtoApi'

defineProps<{
  articles: DevtoArticleSummary[]
  pending?: boolean
  error?: boolean
}>()

const emit = defineEmits<{
  retry: []
}>()
</script>

<template>
  <section
    v-if="pending || error || articles.length > 0"
    class="mt-16 border-t border-stone pt-10"
    aria-labelledby="related-articles-heading"
  >
    <div class="mb-8">
      <p class="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-ink dark:text-paper">Keep reading</p>
      <h2 id="related-articles-heading" class="text-3xl sm:text-4xl">Related articles</h2>
    </div>

    <div v-if="pending" class="grid grid-cols-1 gap-7 md:grid-cols-2 lg:grid-cols-3" aria-hidden="true">
      <div
        v-for="i in 3"
        :key="i"
        class="aspect-[4/5] animate-pulse border border-stone bg-stone/50 dark:bg-white/10"
      />
    </div>

    <ErrorBanner
      v-else-if="error"
      message="Couldn't load related articles. Please try again."
      @retry="emit('retry')"
    />

    <div v-else class="grid grid-cols-1 gap-7 md:grid-cols-2 lg:grid-cols-3">
      <ArticleCard v-for="article in articles" :key="article.id" :article="article" />
    </div>
  </section>
</template>
