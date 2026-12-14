import { watch, reactive, shallowReactive, onScopeDispose } from 'vue'
export const ui = reactive({ dark: localStorage.getItem('orbit.theme') !== 'light', refresh: 0 })
export function toggleTheme() {
  ui.dark = !ui.dark
  localStorage.setItem('orbit.theme', ui.dark ? 'dark' : 'light')
}
// Each panel owns its request. Superseded results must not overwrite newer filters.
export function resource(loader, sources = [], options = {}) {
  let current
  const state = shallowReactive({ data: null, error: false, loading: true, updated: null, load })
  async function load() {
    current?.abort()
    const controller = (current = new AbortController())
    state.loading = true
    state.error = false
    if (!options.keep) state.data = null
    try {
      const result = await loader(controller.signal)
      if (controller.signal.aborted) return
      state.data = result
      state.updated = new Date()
    } catch {
      if (!controller.signal.aborted) state.error = true
    } finally {
      if (!controller.signal.aborted) state.loading = false
    }
  }
  watch([() => ui.refresh, ...sources], load, { immediate: true })
  onScopeDispose(() => current?.abort())
  return state
}
