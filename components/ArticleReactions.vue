<script setup lang="ts">
const props = defineProps<{ reactions: number; url: string }>()

const reactionLabel = computed(() => {
  if (props.reactions === 0) return 'Be the first to react on DEV'
  if (props.reactions === 1) return '1 developer reacted on DEV'
  return `${props.reactions} developers reacted on DEV`
})
</script>

<template>
  <section
    class="mt-12 flex flex-col items-center gap-4 rounded-2xl border border-stone bg-paper px-6 py-8 text-center dark:bg-ink sm:flex-row sm:justify-between sm:text-left"
    aria-label="Reactions"
  >
    <div class="flex items-center gap-3">
      <span class="flex size-11 shrink-0 items-center justify-center rounded-full bg-accent/10 text-accent dark:text-indigo-300">
        <AppIcon name="heart" :size="20" />
      </span>
      <p class="text-sm font-medium text-ink/80 dark:text-paper/80">{{ reactionLabel }}</p>
    </div>
    <a
      :href="url"
      target="_blank"
      rel="noopener noreferrer"
      class="inline-flex min-h-11 items-center gap-2 rounded-lg border border-stone px-4 py-2 text-sm font-semibold text-ink transition-colors hover:border-accent hover:text-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent dark:text-paper dark:hover:text-indigo-300 dark:focus-visible:outline-indigo-300"
    >
      React on DEV
      <AppIcon name="external" :size="15" />
    </a>
  </section>
</template>
