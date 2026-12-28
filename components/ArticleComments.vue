<script setup lang="ts">
import type { DevtoComment } from '~/composables/useDevtoApi'

const MAX_TOP_LEVEL = 20

const props = defineProps<{
  comments: DevtoComment[]
  commentCount: number
  articleUrl: string
  pending?: boolean
  error?: boolean
}>()

const emit = defineEmits<{
  retry: []
}>()

const visibleComments = computed(() => props.comments.slice(0, MAX_TOP_LEVEL))
const hasMore = computed(() => props.comments.length > MAX_TOP_LEVEL)
</script>

<template>
  <section class="mt-16 border-t border-stone pt-10" aria-labelledby="comments-heading">
    <div class="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <p class="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-ink dark:text-paper">Discussion</p>
        <h2 id="comments-heading" class="text-3xl sm:text-4xl">Comments</h2>
      </div>
      <span class="pb-1 text-sm text-ink/75 dark:text-paper/75">
        {{ commentCount }} {{ commentCount === 1 ? 'comment' : 'comments' }}
      </span>
    </div>

    <div v-if="pending" class="space-y-4" aria-hidden="true">
      <div
        v-for="i in 3"
        :key="i"
        class="animate-pulse space-y-3 rounded-xl border border-stone p-5"
      >
        <div class="h-4 w-1/4 rounded bg-stone/50 dark:bg-white/10" />
        <div class="h-3 rounded bg-stone/50 dark:bg-white/10" />
        <div class="h-3 w-2/3 rounded bg-stone/50 dark:bg-white/10" />
      </div>
    </div>

    <ErrorBanner
      v-else-if="error"
      message="Couldn't load comments. Please try again."
      @retry="emit('retry')"
    />

    <div v-else-if="comments.length === 0" class="border border-stone p-8 text-center">
      <p class="text-ink/75 dark:text-paper/75">No comments yet. Start the conversation on DEV.</p>
    </div>

    <template v-else>
      <div class="space-y-6">
        <CommentItem v-for="comment in visibleComments" :key="comment.id_code" :comment="comment" />
      </div>
      <div v-if="hasMore" class="mt-8 text-center">
        <a
          :href="articleUrl"
          target="_blank"
          rel="noopener noreferrer"
          class="inline-flex min-h-11 items-center gap-2 py-2 text-sm font-semibold text-accent transition-colors hover:text-accent-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent dark:text-indigo-300 dark:hover:text-indigo-200 dark:focus-visible:outline-indigo-300"
        >
          View all comments on DEV
          <AppIcon name="external" :size="15" />
        </a>
      </div>
    </template>

    <div class="mt-10 text-center">
      <a
        :href="articleUrl"
        target="_blank"
        rel="noopener noreferrer"
        class="inline-flex min-h-11 items-center gap-2 rounded-lg bg-accent px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-accent-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent dark:focus-visible:outline-indigo-300"
      >
        Join the discussion on DEV
        <AppIcon name="external" :size="15" />
      </a>
    </div>
  </section>
</template>
