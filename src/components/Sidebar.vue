<template>
  <div class="p-4 space-y-4">
    <!-- Project Title -->
    <div class="space-y-2">
      <input
        :value="metaTitle"
        class="input-field text-lg font-bold"
        placeholder="小说标题"
        @change="emit('update-title', $event.target.value)"
      />
      <div class="flex items-center gap-2 text-xs text-text-secondary">
        <span>{{ formatCount(totalWords) }}</span>
        <div class="flex-1 h-1.5 progress-block rounded-full">
          <div
            class="h-full rounded-full transition-all duration-500"
            :style="{ width: overallPercent + '%', background: 'var(--color-progress-fill)' }"
          />
        </div>
        <span>{{ overallPercent }}%</span>
      </div>
    </div>

    <!-- Chapter List -->
    <div class="space-y-1">
      <div class="flex items-center justify-between mb-2">
        <h2 class="text-sm font-semibold text-text-secondary uppercase tracking-wider">章节</h2>
        <button
          class="text-xs px-2 py-1 rounded bg-accent/20 text-accent hover:bg-accent/30 transition"
          @click="emit('add')"
        >
          + 添加
        </button>
      </div>

      <div
        v-for="(ch, i) in chapters"
        :key="i"
        class="group flex items-center gap-2 px-3 py-2 rounded-lg cursor-pointer transition-all duration-200 hover:bg-white/5"
        :class="{ 'bg-white/10': active === i }"
        @click="emit('select', i)"
      >
        <span class="text-xs text-text-secondary font-mono w-6 shrink-0">
          {{ String(i + 1).padStart(2, '0') }}
        </span>
        <div class="flex-1 min-w-0">
          <p class="text-sm truncate">{{ ch.title }}</p>
          <p class="text-xs text-text-secondary truncate">{{ ch.description }}</p>
        </div>
        <div class="flex items-center gap-1 shrink-0">
          <span class="text-xs text-text-secondary">{{ getChapterPercent(i) }}%</span>
          <button
            class="opacity-0 group-hover:opacity-100 p-0.5 rounded hover:bg-red-500/20 text-red-400 transition"
            @click.stop="emit('remove', i)"
            title="删除章节"
          >
            <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>
    </div>

    <!-- Target Words Setting -->
    <div class="pt-4 border-t border-border">
      <label class="text-xs text-text-secondary block mb-1">总目标字数</label>
      <input
        type="number"
        class="input-field text-sm"
        :value="targetWords"
        @change="emit('update-target', parseInt($event.target.value) || 100000)"
      />
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  chapters: { type: Array, default: () => [] },
  active: { type: Number, default: null },
  wordCounts: { type: Object, default: () => ({}) },
  totalWords: { type: Number, default: 0 },
  targetWords: { type: Number, default: 100000 },
  metaTitle: { type: String, default: '' },
})

const emit = defineEmits(['select', 'add', 'remove', 'update-title', 'update-target'])

const overallPercent = computed(() => {
  if (!props.targetWords) return 0
  return Math.min(100, Math.round((props.totalWords / props.targetWords) * 100))
})

function getChapterPercent(index) {
  const ch = props.chapters[index]
  if (!ch) return 0
  const current = props.wordCounts[index] || 0
  const target = ch.targetWords || 3000
  return Math.min(100, Math.round((current / target) * 100))
}

function formatCount(n) {
  if (n >= 10000) return (n / 10000).toFixed(1) + '万'
  return n.toLocaleString()
}
</script>
