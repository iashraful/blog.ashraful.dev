<script setup lang="ts">
import type { DevtoComment } from '~/composables/useDevtoApi'

defineOptions({ name: 'CommentItem' })

defineProps<{
  comment: DevtoComment
}>()

function formatCommentDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}
</script>

<template>
  <article class="rounded-xl border border-stone bg-paper p-5 dark:bg-ink">
    <header class="mb-3 flex items-center gap-3">
      <img
        v-if="comment.user?.profile_image"
        :src="comment.user.profile_image"
        :alt="comment.user.name || comment.user.username"
        class="size-9 rounded-full border border-stone object-cover"
        loading="lazy"
      >
      <div class="min-w-0">
        <a
          :href="`https://dev.to/${comment.user?.username ?? ''}`"
          target="_blank"
          rel="noopener noreferrer"
          class="text-sm font-semibold text-ink hover:text-accent dark:text-paper dark:hover:text-indigo-300"
        >
          {{ comment.user?.name || comment.user?.username || 'DEV community member' }}
        </a>
        <p class="text-xs text-ink/75 dark:text-paper/75">
          {{ formatCommentDate(comment.created_at) }}
        </p>
      </div>
    </header>

    <div class="prose-devto text-sm" v-html="comment.body_html" />

    <div v-if="comment.children?.length" class="mt-5 space-y-4 border-l-2 border-stone pl-4 sm:pl-5">
      <CommentItem
        v-for="child in comment.children"
        :key="child.id_code"
        :comment="child"
      />
    </div>
  </article>
</template>
