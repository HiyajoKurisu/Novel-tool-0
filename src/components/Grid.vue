<template>
  <div class="space-y-4">
    <h2 class="text-sm font-semibold text-text-secondary uppercase tracking-wider">
      进度看板
    </h2>

    <!-- Overall progress -->
    <div class="space-y-1">
      <div class="flex justify-between text-xs text-text-secondary">
        <span>总进度</span>
        <span>{{ formatCount(totalWords) }} / {{ formatCount(targetWords) }}</span>
      </div>
      <div class="h-3 progress-block" :style="{ '--progress': overallFraction }">
        <div class="absolute inset-0 z-10 flex items-center justify-center text-[10px] font-bold text-white mix-blend-difference">
          {{ overallPercent }}%
        </div>
      </div>
    </div>

    <!-- Chapter grid blocks -->
    <div
      class="grid gap-2"
      :class="compact ? 'grid-cols-4' : 'grid-cols-3 sm:grid-cols-4'"
    >
      <div
        v-for="(ch, i) in chapters"
        :key="i"
        class="relative group"
      >
        <div
          class="aspect-square progress-block"
          :style="{ '--progress': getChapterFraction(i) }"
        >
          <div class="absolute inset-0 z-10 flex flex-col items-center justify-center p-1">
            <span class="text-[10px] font-mono text-text-secondary leading-none">
              {{ String(i + 1).padStart(2, '0') }}
            </span>
            <span
              class="text-xs font-bold leading-none mt-0.5"
              :class="getChapterPercent(i) >= 100 ? 'text-green-400' : 'text-text-primary'"
            >
              {{ getChapterPercent(i) }}%
            </span>
          </div>
        </div>
        <!-- Tooltip -->
        <div
          v-if="!compact"
          class="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2 py-1 rounded bg-black/90 text-white text-xs whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-20"
        >
          {{ ch.title }}: {{ wordCounts[i] || 0 }} / {{ ch.targetWords || 3000 }}字
        </div>
      </div>
    </div>

    <!-- Legend (non-compact only) -->
    <div v-if="!compact" class="flex items-center gap-3 text-xs text-text-secondary pt-2">
      <div class="flex items-center gap-1">
        <div class="w-3 h-3 progress-block" style="--progress: 0" />
        <span>未开始</span>
      </div>
      <div class="flex items-center gap-1">
        <div class="w-3 h-3 progress-block" style="--progress: 0.5" />
        <span>进行中</span>
      </div>
      <div class="flex items-center gap-1">
        <div class="w-3 h-3 progress-block" style="--progress: 1" />
        <span>已完成</span>
      </div>
    </div>

    <!-- Stats (non-compact only) -->
    <div v-if="!compact" class="grid grid-cols-2 gap-3 pt-2">
      <div class="glass-card p-3 text-center">
        <p class="text-2xl font-bold text-accent">{{ completedChapters }}</p>
        <p class="text-xs text-text-secondary">已完成章节</p>
      </div>
      <div class="glass-card p-3 text-center">
        <p class="text-2xl font-bold text-accent">{{ formatCount(avgWords) }}</p>
        <p class="text-xs text-text-secondary">平均每章字数</p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  chapters: { type: Array, default: () => [] },
  wordCounts: { type: Object, default: () => ({}) },
  totalWords: { type: Number, default: 0 },
  targetWords: { type: Number, default: 100000 },
  compact: { type: Boolean, default: false },
})

const overallPercent = computed(() => {
  if (!props.targetWords) return 0
  return Math.min(100, Math.round((props.totalWords / props.targetWords) * 100))
})

const overallFraction = computed(() => {
  if (!props.targetWords) return 0
  return Math.min(1, props.totalWords / props.targetWords)
})

const completedChapters = computed(() => {
  return props.chapters.filter((ch, i) => {
    const target = ch.targetWords || 3000
    return (props.wordCounts[i] || 0) >= target
  }).length
})

const avgWords = computed(() => {
  const count = props.chapters.length
  if (!count) return 0
  return Math.round(props.totalWords / count)
})

function getChapterPercent(index) {
  const ch = props.chapters[index]
  if (!ch) return 0
  const current = props.wordCounts[index] || 0
  const target = ch.targetWords || 3000
  return Math.min(100, Math.round((current / target) * 100))
}

function getChapterFraction(index) {
  const ch = props.chapters[index]
  if (!ch) return 0
  const current = props.wordCounts[index] || 0
  const target = ch.targetWords || 3000
  return Math.min(1, current / target)
}

function formatCount(n) {
  if (n >= 10000) return (n / 10000).toFixed(1) + '万'
  return n.toLocaleString()
}
</script>
