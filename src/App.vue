<template>
  <!-- Auth Screen -->
  <div v-if="!gh.connected.value" class="min-h-screen flex items-center justify-center p-4">
    <div class="glass-card p-8 w-full max-w-md">
      <h1 class="text-2xl font-bold mb-2 text-center">Novel Helper</h1>
      <p class="text-text-secondary text-sm mb-6 text-center">可视化小说写作工具</p>

      <div class="space-y-4">
        <div>
          <label class="block text-sm text-text-secondary mb-1">GitHub Token (PAT)</label>
          <input
            v-model="tokenInput"
            type="password"
            class="input-field"
            placeholder="ghp_xxxxxxxxxxxx"
          />
        </div>
        <div>
          <label class="block text-sm text-text-secondary mb-1">仓库 (user/repo)</label>
          <input
            v-model="repoInput"
            type="text"
            class="input-field"
            placeholder="username/my-novel"
            @keyup.enter="handleConnect"
          />
        </div>
        <button class="btn-primary w-full" :disabled="gh.loading.value" @click="handleConnect">
          {{ gh.loading.value ? '连接中...' : '连接仓库' }}
        </button>
        <p v-if="gh.error.value" class="text-red-400 text-sm text-center">{{ gh.error.value }}</p>
      </div>
    </div>
  </div>

  <!-- Main App -->
  <div v-else class="h-screen flex flex-col overflow-hidden">
    <!-- Top Bar -->
    <header class="flex items-center justify-between px-4 py-2 border-b border-border bg-surface-elevated/50 backdrop-blur-sm shrink-0 z-50">
      <div class="flex items-center gap-3">
        <!-- Mobile hamburger -->
        <button class="md:hidden p-1" @click="drawerOpen = !drawerOpen">
          <svg class="w-6 h-6 text-text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>
        <h1 class="text-lg font-semibold tracking-tight">Novel Helper</h1>
        <span v-if="editor.meta.value" class="text-text-secondary text-sm hidden sm:inline">
          {{ editor.meta.value.title }}
        </span>
      </div>
      <div class="flex items-center gap-2">
        <span class="text-xs text-text-secondary hidden sm:inline">
          {{ formatCount(editor.totalWords.value) }} / {{ formatCount(editor.meta.value?.targetWords || 0) }} 字
        </span>
        <button class="btn-primary text-xs px-3 py-1.5" @click="handleExport">
          导出
        </button>
        <button class="p-2 rounded-lg hover:bg-white/10 transition" @click="theme.toggle()" :title="theme.current.value === 'default' ? '切换粗野风' : '切换深邃风'">
          <svg v-if="theme.current.value === 'default'" class="w-5 h-5 text-text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
          </svg>
          <svg v-else class="w-5 h-5 text-text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
          </svg>
        </button>
      </div>
    </header>

    <!-- Mobile: Sticky progress bar -->
    <div class="md:hidden shrink-0" ref="mobileProgressRef">
      <div
        class="transition-all duration-300 ease-in-out overflow-hidden"
        :class="mobileProgressCompact ? 'h-2' : ''"
      >
        <div v-if="!mobileProgressCompact" class="p-4">
          <Grid
            :chapters="editor.meta.value?.chapters || []"
            :word-counts="editor.wordCounts"
            :total-words="editor.totalWords.value"
            :target-words="editor.meta.value?.targetWords || 100000"
            compact
          />
        </div>
        <div v-else class="h-2 flex">
          <div
            v-for="(ch, i) in editor.meta.value?.chapters || []"
            :key="i"
            class="h-full border-r border-border last:border-r-0"
            :style="{
              flex: ch.targetWords || 1,
              background: `linear-gradient(to right, var(--color-progress-fill) ${getChapterPercent(i)}%, var(--color-progress-bg) ${getChapterPercent(i)}%)`,
            }"
          />
        </div>
      </div>
    </div>

    <!-- Main Content Area -->
    <div class="flex flex-1 overflow-hidden">
      <!-- Sidebar (desktop: always visible) -->
      <aside class="shrink-0 w-64 border-r border-border bg-surface overflow-y-auto hidden md:block">
        <Sidebar
          :chapters="editor.meta.value?.chapters || []"
          :active="editor.activeChapter.value"
          :word-counts="editor.wordCounts"
          :total-words="editor.totalWords.value"
          :target-words="editor.meta.value?.targetWords || 100000"
          :meta-title="editor.meta.value?.title || ''"
          @select="handleSelectChapter"
          @add="handleAddChapter"
          @remove="handleRemoveChapter"
          @update-title="handleUpdateTitle"
          @update-target="handleUpdateTarget"
        />
      </aside>

      <!-- Mobile drawer overlay -->
      <Teleport to="body">
        <Transition name="fade">
          <div
            v-if="drawerOpen"
            class="fixed inset-0 bg-black/50 z-40 md:hidden"
            @click="drawerOpen = false"
          />
        </Transition>
        <Transition name="drawer">
          <aside
            v-if="drawerOpen"
            class="fixed left-0 top-0 bottom-0 w-72 bg-surface border-r border-border z-50 overflow-y-auto md:hidden"
          >
            <Sidebar
              :chapters="editor.meta.value?.chapters || []"
              :active="editor.activeChapter.value"
              :word-counts="editor.wordCounts"
              :total-words="editor.totalWords.value"
              :target-words="editor.meta.value?.targetWords || 100000"
              :meta-title="editor.meta.value?.title || ''"
              @select="handleSelectChapterMobile"
              @add="handleAddChapter"
              @remove="handleRemoveChapter"
              @update-title="handleUpdateTitle"
              @update-target="handleUpdateTarget"
            />
          </aside>
        </Transition>
      </Teleport>

      <!-- Center: Editor -->
      <main ref="editorAreaRef" class="flex-1 overflow-y-auto p-4 md:p-6 space-y-4">
        <Editor
          v-for="(ch, i) in editor.meta.value?.chapters || []"
          :key="i"
          :chapter="ch"
          :index="i"
          :text="editor.chapters[i] || ''"
          :word-count="editor.wordCounts[i] || 0"
          :is-active="editor.activeChapter.value === i"
          :is-dirty="editor.dirtyFlags[i] || false"
          @toggle="handleToggleChapter(i)"
          @update-text="(text) => editor.updateChapterText(i, text)"
          @save="handleSaveChapter(i)"
        />
        <div v-if="!editor.meta.value?.chapters?.length" class="text-center text-text-secondary py-20">
          <p class="text-lg mb-2">还没有章节</p>
          <p class="text-sm">在左侧点击「添加章节」开始创作</p>
        </div>
      </main>

      <!-- Right: Grid (desktop only) -->
      <aside class="hidden lg:block shrink-0 w-80 border-l border-border overflow-y-auto p-4">
        <Grid
          :chapters="editor.meta.value?.chapters || []"
          :word-counts="editor.wordCounts"
          :total-words="editor.totalWords.value"
          :target-words="editor.meta.value?.targetWords || 100000"
        />
      </aside>
    </div>

    <!-- Save status indicator -->
    <Transition name="fade">
      <div v-if="saveMessage" class="fixed bottom-4 right-4 glass-card px-4 py-2 text-sm z-50">
        {{ saveMessage }}
      </div>
    </Transition>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { useGitHub } from './composables/useGitHub.js'
import { useEditor } from './composables/useEditor.js'
import { useTheme } from './composables/useTheme.js'
import Sidebar from './components/Sidebar.vue'
import Grid from './components/Grid.vue'
import Editor from './components/Editor.vue'

const gh = useGitHub()
const editor = useEditor(gh)
const theme = useTheme()

// Auth form
const tokenInput = ref(gh.token.value)
const repoInput = ref(gh.repo.value)

// UI state
const drawerOpen = ref(false)
const saveMessage = ref('')
const mobileProgressCompact = ref(false)
const mobileProgressRef = ref(null)
const editorAreaRef = ref(null)

async function handleConnect() {
  gh.setToken(tokenInput.value)
  gh.setRepo(repoInput.value)
  const ok = await gh.connect()
  if (ok) {
    await editor.loadMeta()
    const chapters = editor.meta.value?.chapters || []
    await Promise.all(chapters.map((_, i) => editor.loadChapter(i)))
  }
}

function handleSelectChapter(index) {
  editor.activeChapter.value = index
  scrollToChapter(index)
}

function handleSelectChapterMobile(index) {
  editor.activeChapter.value = index
  drawerOpen.value = false
  scrollToChapter(index)
}

function scrollToChapter(index) {
  const el = document.getElementById(`chapter-${index}`)
  if (el) {
    el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
}

function handleToggleChapter(index) {
  if (editor.activeChapter.value === index) {
    editor.activeChapter.value = null
  } else {
    editor.activeChapter.value = index
  }
}

async function handleSaveChapter(index) {
  const saved = await editor.saveChapter(index)
  if (saved) {
    flashMessage('已保存')
  }
}

function handleAddChapter() {
  editor.addChapter()
}

function handleRemoveChapter(index) {
  if (confirm(`确定删除「${editor.meta.value.chapters[index].title}」？`)) {
    editor.removeChapter(index)
  }
}

function handleUpdateTitle(val) {
  if (editor.meta.value) {
    editor.meta.value.title = val
    editor.saveMeta()
  }
}

function handleUpdateTarget(val) {
  if (editor.meta.value) {
    editor.meta.value.targetWords = val
    editor.saveMeta()
  }
}

async function handleExport() {
  try {
    await editor.exportNovel()
    flashMessage('导出成功')
  } catch (e) {
    flashMessage('导出失败: ' + e.message)
  }
}

function flashMessage(msg) {
  saveMessage.value = msg
  setTimeout(() => {
    saveMessage.value = ''
  }, 2000)
}

function formatCount(n) {
  if (n >= 10000) return (n / 10000).toFixed(1) + '万'
  return n.toLocaleString()
}

function getChapterPercent(index) {
  const ch = editor.meta.value?.chapters?.[index]
  if (!ch) return 0
  const current = editor.wordCounts[index] || 0
  const target = ch.targetWords || 3000
  return Math.min(100, Math.round((current / target) * 100))
}

// Mobile scroll listener for progress bar compact mode
function onScroll() {
  if (window.innerWidth >= 768) return
  const el = mobileProgressRef.value
  if (!el) return
  const rect = el.getBoundingClientRect()
  mobileProgressCompact.value = rect.bottom < 0
}

onMounted(() => {
  window.addEventListener('scroll', onScroll, { passive: true })
})

onUnmounted(() => {
  window.removeEventListener('scroll', onScroll)
})

// Auto-restore session
onMounted(async () => {
  if (gh.token.value && gh.repo.value) {
    const ok = await gh.connect()
    if (ok) {
      await editor.loadMeta()
      const chapters = editor.meta.value?.chapters || []
      await Promise.all(chapters.map((_, i) => editor.loadChapter(i)))
    }
  }
})
</script>
