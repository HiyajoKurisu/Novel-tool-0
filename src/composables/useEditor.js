import { ref, reactive, watch, onMounted, onUnmounted } from 'vue'

const AUTO_SAVE_INTERVAL = 300000 // 5 minutes

/**
 * Count Chinese characters (non-ASCII printable range)
 */
function countChineseChars(text) {
  const matches = text.match(/[^\x00-\xff]/g)
  return matches ? matches.length : 0
}

/**
 * Simple hash for dirty-checking
 */
function simpleHash(str) {
  let hash = 0
  for (let i = 0; i < str.length; i++) {
    const chr = str.charCodeAt(i)
    hash = ((hash << 5) - hash) + chr
    hash |= 0
  }
  return hash
}

export function useEditor(github) {
  // Project metadata (outline tree)
  const meta = ref(null)
  // Chapter contents: { [index]: string }
  const chapters = reactive({})
  // Chapter word counts: { [index]: number }
  const wordCounts = reactive({})
  // Dirty flags: { [index]: boolean }
  const dirtyFlags = reactive({})
  // Content hashes for dirty detection: { [index]: number }
  const contentHashes = reactive({})
  // Currently expanded chapter index (null = all collapsed)
  const activeChapter = ref(null)
  // Total word count across all chapters
  const totalWords = ref(0)
  // Auto-save timer
  let autoSaveTimer = null

  /**
   * Recalculate total word count
   */
  function recalcTotal() {
    totalWords.value = Object.values(wordCounts).reduce((sum, n) => sum + n, 0)
  }

  /**
   * Load meta.json from GitHub
   */
  async function loadMeta() {
    const data = await github.readMeta()
    if (!data) {
      // Create default meta structure
      meta.value = {
        title: '我的小说',
        targetWords: 100000,
        chapters: [
          { title: '第一章', description: '故事的开端...', targetWords: 3000 },
        ],
      }
    } else {
      meta.value = data
    }
    return meta.value
  }

  /**
   * Save meta.json to GitHub
   */
  async function saveMeta() {
    if (!meta.value) return
    await github.writeMeta(meta.value)
  }

  /**
   * Load a single chapter's text
   */
  async function loadChapter(index) {
    const text = await github.readChapter(index)
    chapters[index] = text
    wordCounts[index] = countChineseChars(text)
    contentHashes[index] = simpleHash(text)
    dirtyFlags[index] = false
    recalcTotal()
    return text
  }

  /**
   * Update chapter text (from editor input)
   */
  function updateChapterText(index, text) {
    chapters[index] = text
    wordCounts[index] = countChineseChars(text)
    recalcTotal()

    const hash = simpleHash(text)
    if (hash !== contentHashes[index]) {
      dirtyFlags[index] = true
    }
  }

  /**
   * Save a single chapter to GitHub
   */
  async function saveChapter(index) {
    if (!dirtyFlags[index]) return false
    await github.writeChapter(index, chapters[index] || '')
    contentHashes[index] = simpleHash(chapters[index] || '')
    dirtyFlags[index] = false
    return true
  }

  /**
   * Save all dirty chapters
   */
  async function saveAllDirty() {
    const dirtyIndices = Object.keys(dirtyFlags)
      .filter(i => dirtyFlags[i])
      .map(Number)

    if (dirtyIndices.length === 0) return 0

    await Promise.all(dirtyIndices.map(i => saveChapter(i)))
    return dirtyIndices.length
  }

  /**
   * Reset auto-save timer (called after every save)
   */
  function resetAutoSave() {
    if (autoSaveTimer) clearTimeout(autoSaveTimer)
    autoSaveTimer = setTimeout(async () => {
      const count = await saveAllDirty()
      if (count > 0) {
        console.log(`[AutoSave] Saved ${count} chapter(s)`)
      }
      resetAutoSave()
    }, AUTO_SAVE_INTERVAL)
  }

  /**
   * Manual save handler (Ctrl+S)
   */
  async function manualSave() {
    const count = await saveAllDirty()
    resetAutoSave()
    return count
  }

  /**
   * Add a new chapter to meta
   */
  function addChapter(title = '新章节', description = '', targetWords = 3000) {
    if (!meta.value) return
    meta.value.chapters.push({ title, description, targetWords })
  }

  /**
   * Remove a chapter from meta
   */
  function removeChapter(index) {
    if (!meta.value) return
    meta.value.chapters.splice(index, 1)
    delete chapters[index]
    delete wordCounts[index]
    delete dirtyFlags[index]
    delete contentHashes[index]
    recalcTotal()
  }

  /**
   * Export all chapters as a downloadable .txt file
   */
  async function exportNovel() {
    const text = await github.exportAll(meta.value.chapters)
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${meta.value.title || '小说'}.txt`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  /**
   * Global keydown listener for Ctrl+S / Cmd+S
   */
  function onKeyDown(e) {
    if ((e.ctrlKey || e.metaKey) && e.key === 's') {
      e.preventDefault()
      manualSave()
    }
  }

  onMounted(() => {
    document.addEventListener('keydown', onKeyDown)
    resetAutoSave()
  })

  onUnmounted(() => {
    document.removeEventListener('keydown', onKeyDown)
    if (autoSaveTimer) clearTimeout(autoSaveTimer)
  })

  return {
    meta,
    chapters,
    wordCounts,
    dirtyFlags,
    activeChapter,
    totalWords,
    loadMeta,
    saveMeta,
    loadChapter,
    updateChapterText,
    saveChapter,
    saveAllDirty,
    manualSave,
    addChapter,
    removeChapter,
    exportNovel,
  }
}
