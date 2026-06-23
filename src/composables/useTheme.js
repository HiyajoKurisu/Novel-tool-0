import { ref, watch } from 'vue'

const THEMES = ['default', 'brutalism']

export function useTheme() {
  const current = ref(localStorage.getItem('novel_helper_theme') || 'default')

  function setTheme(name) {
    if (!THEMES.includes(name)) return
    current.value = name
    document.documentElement.setAttribute('data-theme', name)
    localStorage.setItem('novel_helper_theme', name)
  }

  function toggle() {
    const next = current.value === 'default' ? 'brutalism' : 'default'
    setTheme(next)
  }

  // Apply on init
  document.documentElement.setAttribute('data-theme', current.value)

  return {
    current,
    themes: THEMES,
    setTheme,
    toggle,
  }
}
