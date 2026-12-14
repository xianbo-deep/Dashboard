import { onMounted, onScopeDispose, ref, computed } from 'vue'
import { dashboardSocket, summary } from '@/api/monitor'
import { token } from '@/api/session'
import { resource } from './resource'
export function useLive() {
  let socket,
    retry,
    attempts = 0,
    closed = false,
    version = 0,
    connected = false
  const status = ref('连接中'),
    latest = ref(null)
  const snapshot = resource(
    async (signal) => {
      const start = version
      const data = await summary(signal)
      if (start === version && !signal.aborted) latest.value = null
      return data
    },
    [],
    { keep: true },
  )
  const stats = computed(() => ({ ...snapshot.data, ...latest.value }))
  function reconnect() {
    if (closed || !token()) return
    status.value = '重连中'
    retry = setTimeout(connect, Math.min(30000, 1000 * 2 ** attempts++))
  }
  function connect() {
    if (closed || !token()) return
    try {
      socket = dashboardSocket()
    } catch {
      return reconnect()
    }
    socket.onopen = () => {
      if (closed) return
      status.value = '实时连接'
      if ((connected || attempts || snapshot.error) && !snapshot.loading) snapshot.load()
      connected = true
      attempts = 0
    }
    socket.onmessage = ({ data }) => {
      if (closed) return
      let event
      try {
        event = JSON.parse(data)
      } catch {
        return
      }
      const { pv, uv, online_count } = event || {}
      if (event?.type !== 'dashboard_stats' || ![pv, uv, online_count].every(Number.isFinite)) return
      version++
      latest.value = { pv, uv, online_count }
    }
    socket.onclose = reconnect
  }
  onMounted(connect)
  onScopeDispose(() => {
    closed = true
    clearTimeout(retry)
    socket?.close()
  })
  return { snapshot, stats, status }
}
