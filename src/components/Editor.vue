<template>
  <div
    :id="'chapter-' + index"
    class="glass-card overflow-hidden scroll-mt-4"
  >
    <!-- Header (always visible) -->
    <div
      class="flex items-center justify-between px-4 py-3 cursor-pointer select-none hover:bg-white/5 transition-colors"
      @click="$emit('toggle')"
    >
      <div class="flex items-center gap-3 min-w-0">
        <span class="text-xs font-mono text-text-secondary shrink-0">
          {{ String(index + 1).padStart(2, '0') }}
        </span>
        <h3 class="font-semibold truncate">{{ chapter.title }}</h3>
        <span v-if="isDirty" class="w-2 h-2 rounded-full bg-amber-400 shrink-0" title="未保存" />
      </div>
      <div class="flex items-center gap-3 shrink-0">
        <span class="text-sm font-mono" :class="percent >= 100 ? 'text-green-400' : 'text-text-secondary'">
          {{ percent }}%
        </span>
        <svg
          class="w-4 h-4 text-text-secondary transition-transform duration-300"
          :class="{ 'rotate-180': isActive }"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" />
        </svg>
      </div>
    </div>

    <!-- Collapsed: description preview -->
    <div v-if="!isActive" class="px-4 pb-3">
      <p class="text-sm text-text-secondary line-clamp-2">
        {{ chapter.description || '暂无简介' }}
      </p>
      <!-- Mini progress bar -->
      <div class="mt-2 h-1 progress-block rounded-full">
        <div
          class="h-full rounded-full transition-all duration-500"
          :style="{ width: percent + '%', background: 'var(--color-progress-fill)' }"
        />
      </div>
    </div>

    <!-- Expanded: editor -->
    <div v-show="isActive" class="px-4 pb-4 space-y-3">
      <!-- Chapter meta -->
      <div class="flex items-center gap-2">
        <input
          :value="chapter.title"
          class="input-field text-sm flex-1"
          placeholder="章节标题"
          @change="updateChapterTitle($event.target.value)"
        />
        <input
          :value="chapter.targetWords"
          type="number"
          class="input-field text-sm w-24"
          placeholder="目标字数"
          @change="updateChapterTarget($event.target.value)"
        />
      </div>
      <input
        :value="chapter.description"
        class="input-field text-sm"
        placeholder="章节简介 / 大纲"
        @change="updateChapterDesc($event.target.value)"
      />

      <!-- Textarea -->
      <div class="relative">
        <textarea
          ref="textareaRef"
          :value="text"
          class="w-full min-h-[300px] md:min-h-[400px] p-4 rounded-lg bg-input-bg border border-border text-text-primary text-sm leading-relaxed resize-y focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/20 transition"
          :style="{ borderRadius: 'var(--radius)' }"
          placeholder="开始写作..."
          @input="handleInput"
        />
        <!-- Word count badge -->
        <div class="absolute bottom-3 right-3 flex items-center gap-2">
          <span class="text-xs text-text-secondary bg-surface/80 backdrop-blur-sm px-2 py-0.5 rounded">
            {{ wordCount }} 字
          </span>
          <button
            v-if="isDirty"
            class="text-xs bg-accent/90 text-white px-2 py-0.5 rounded hover:bg-accent transition"
            @click="$emit('save')"
          >
            保存
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'

const props = defineProps({
  chapter: { type: Object, required: true },
  index: { type: Number, required: true },
  text: { type: String, default: '' },
  wordCount: { type: Number, default: 0 },
  isActive: { type: Boolean, default: false },
  isDirty: { type: Boolean, default: false },
})

const emit = defineEmits(['toggle', 'update-text', 'save'])

const textareaRef = ref(null)

const percent = computed(() => {
  const target = props.chapter.targetWords || 3000
  return Math.min(100, Math.round((props.wordCount / target) * 100))
})

function handleInput(e) {
  emit('update-text', e.target.value)
}

function updateChapterTitle(val) {
  props.chapter.title = val
}

function updateChapterDesc(val) {
  props.chapter.description = val
}

function updateChapterTarget(val) {
  props.chapter.targetWords = parseInt(val) || 3000
}
</script>
