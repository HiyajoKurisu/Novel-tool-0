import { reactive, ref } from 'vue'

const API_BASE = 'https://api.github.com'

/**
 * UTF-8 safe Base64 encoding/decoding
 * Avoids DOMException from btoa() with non-ASCII characters
 */
function utf8ToBase64(str) {
  const encoder = new TextEncoder()
  const bytes = encoder.encode(str)
  let binary = ''
  for (const byte of bytes) {
    binary += String.fromCharCode(byte)
  }
  return btoa(binary)
}

function base64ToUtf8(base64) {
  const binary = atob(base64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i)
  }
  const decoder = new TextDecoder()
  return decoder.decode(bytes)
}

/**
 * GitHub API composable for reading/writing files in a repo
 */
export function useGitHub() {
  const token = ref(localStorage.getItem('novel_helper_token') || '')
  const repo = ref(localStorage.getItem('novel_helper_repo') || '')
  const connected = ref(false)
  const loading = ref(false)
  const error = ref('')

  // In-memory SHA cache to avoid refetching for PUT operations
  const shaCache = reactive({})

  function setToken(t) {
    token.value = t
    localStorage.setItem('novel_helper_token', t)
  }

  function setRepo(r) {
    repo.value = r
    localStorage.setItem('novel_helper_repo', r)
    // Clear sha cache when repo changes
    Object.keys(shaCache).forEach(k => delete shaCache[k])
  }

  async function request(path, options = {}) {
    const url = `${API_BASE}/repos/${repo.value}${path}`
    const headers = {
      'Authorization': `Bearer ${token.value}`,
      'Accept': 'application/vnd.github.v3+json',
      ...options.headers,
    }

    const res = await fetch(url, { ...options, headers })

    if (!res.ok) {
      const body = await res.json().catch(() => ({}))
      throw new Error(body.message || `GitHub API error: ${res.status}`)
    }

    return res.json()
  }

  /**
   * Test connection by fetching repo metadata
   */
  async function connect() {
    if (!token.value || !repo.value) {
      error.value = '请填写 Token 和仓库名'
      return false
    }
    loading.value = true
    error.value = ''
    try {
      await request('')
      connected.value = true
      return true
    } catch (e) {
      error.value = e.message
      connected.value = false
      return false
    } finally {
      loading.value = false
    }
  }

  /**
   * Read a file from the repo, returning decoded content and sha
   */
  async function readFile(path) {
    const data = await request(`/contents/${path}`)
    shaCache[path] = data.sha
    return {
      content: base64ToUtf8(data.content),
      sha: data.sha,
    }
  }

  /**
   * Write/update a file. Uses cached sha or fetches it first.
   */
  async function writeFile(path, content, message = `Update ${path}`) {
    let sha = shaCache[path]
    if (!sha) {
      try {
        const existing = await request(`/contents/${path}`)
        sha = existing.sha
      } catch {
        // File doesn't exist yet, sha stays undefined
      }
    }

    const body = {
      message,
      content: utf8ToBase64(content),
    }
    if (sha) body.sha = sha

    const data = await request(`/contents/${path}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })

    shaCache[path] = data.content.sha
    return data
  }

  /**
   * Convenience: read meta.json (project outline + progress tree)
   */
  async function readMeta() {
    try {
      const { content } = await readFile('meta.json')
      return JSON.parse(content)
    } catch (e) {
      if (e.message.includes('Not Found') || e.message.includes('404')) {
        return null
      }
      throw e
    }
  }

  /**
   * Convenience: write meta.json
   */
  async function writeMeta(meta) {
    return writeFile('meta.json', JSON.stringify(meta, null, 2), 'Update meta.json')
  }

  /**
   * Convenience: read a chapter text file
   */
  async function readChapter(index) {
    const path = `chapters/${String(index).padStart(3, '0')}.txt`
    try {
      const { content } = await readFile(path)
      return content
    } catch (e) {
      if (e.message.includes('Not Found') || e.message.includes('404')) {
        return ''
      }
      throw e
    }
  }

  /**
   * Convenience: write a chapter text file
   */
  async function writeChapter(index, content) {
    const path = `chapters/${String(index).padStart(3, '0')}.txt`
    return writeFile(path, content, `Update chapter ${index}`)
  }

  /**
   * Download all chapters and concatenate into a single text blob
   */
  async function exportAll(chapters) {
    const results = await Promise.all(
      chapters.map((ch, i) => readChapter(i).catch(() => ''))
    )
    const full = chapters
      .map((ch, i) => `【${ch.title}】\n\n${results[i]}`)
      .join('\n\n\n')
    return full
  }

  return {
    token,
    repo,
    connected,
    loading,
    error,
    shaCache,
    setToken,
    setRepo,
    connect,
    readFile,
    writeFile,
    readMeta,
    writeMeta,
    readChapter,
    writeChapter,
    exportAll,
  }
}
