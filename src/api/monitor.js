import axios from 'axios'
import router from '@/router'
import { token, clearSession } from './session'

const endpoint = new URL(import.meta.env.VITE_API_BASE_URL || 'https://api.xbzhong.cn', location.origin)
const api = axios.create({ baseURL: endpoint.href, timeout: 10000 })
api.interceptors.request.use((config) => {
  if (config.url !== '/admin/login' && token()) config.headers.Authorization = 'Bearer ' + token()
  return config
})
function expire(config) {
  if (
    config?.url === '/admin/login' ||
    !token() ||
    config?.headers?.Authorization !== 'Bearer ' + token()
  )
    return
  clearSession()
  router.replace({ name: 'login', query: { expired: '1', next: router.currentRoute.value.fullPath } })
}
api.interceptors.response.use(
  ({ data, config }) => {
    if ([0, 200].includes(data?.code)) return data.data
    if ([1001, 2000, 2001, 2005, 401].includes(data?.code)) expire(config)
    throw Error('服务未能返回有效数据')
  },
  (err) => {
    if (err.response?.status === 401) expire(err.config)
    return Promise.reject(err)
  },
)
export function dashboardSocket() {
  const url = new URL(endpoint)
  url.pathname = url.pathname.replace(/\/$/, '') + '/admin/ws'
  url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:'
  url.searchParams.set('token', token())
  return new WebSocket(url)
}
export async function login(username, password) {
  const result = await api.post('/admin/login', { username, password })
  const value = typeof result === 'string' ? result : result?.token || result?.accessToken
  if (typeof value !== 'string' || !value) throw Error('登录响应无效')
  return value
}
const get = (url, params, signal) => api.get('/admin/' + url, { params, signal })
function list(data) {
  if (data === null) return []
  if (!Array.isArray(data)) throw Error('列表格式异常')
  return data
}
function pageResult(data) {
  if (!Number.isFinite(data?.total) || !(data.page_size > 0) || !(data.page > 0))
    throw Error('分页数据异常')
  return { ...data, list: list(data.list) }
}
export const summary = (signal) =>
  get('dashboard/summary', {}, signal).then((data) => {
    if (![data?.pv, data?.uv, data?.online_count, data?.total_log_count].every(Number.isFinite))
      throw Error('统计数据异常')
    return data
  })
export const historyTrend = (signal) => get('dashboard/trend', {}, signal).then(list)
export const insights = (signal) =>
  get('dashboard/insights', { limit: 6 }, signal).then((data) => {
    if (!data || !('error_logs' in data) || !('geo_stat_items' in data)) throw Error('概览数据异常')
    return { geo: list(data.geo_stat_items), logs: list(data.error_logs) }
  })
// The Go access-log request embeds PageRequest (page_size), while AnalysisRequest binds pageSize.
export const logs = ({ page, pageSize, keyword, status, latency }, signal) =>
  get(
    'accesslog/logs',
    {
      page,
      page_size: pageSize,
      keyword: keyword || undefined,
      status: status || undefined,
      latency: latency || undefined,
    },
    signal,
  ).then(pageResult)
export const metrics = (days, signal) => get('analysis/metrics', { days }, signal)
export const trend = (days, signal) => get('analysis/trend', { days }, signal).then(list)
export const rankings = (days, signal) => get('analysis/rank', { days }, signal).then(list)
export const paths = ({ page, pageSize, days, path }, signal) =>
  get(
    'analysis/' + (path ? 'querypath' : 'path'),
    { page, pageSize, days, path: path || undefined },
    signal,
  ).then(pageResult)
export const sources = (path, days, signal) => get('analysis/source', { path, days }, signal)
export const detail = (kind, path, signal) =>
  get('analysis/pathDetail/' + kind, { path }, signal).then((data) =>
    kind === 'metric' ? data : list(data),
  )
export const performanceTrend = (signal) => get('performance/averageDelay', {}, signal).then(list)
export const slowPages = (signal) => get('performance/slowPages', { limit: 10 }, signal).then(list)
export const visitors = (china, startTime, endTime, signal) =>
  get('visitormap/' + (china ? 'chineseMap' : 'map'), { startTime, endTime }, signal).then(list)
export const discussions = (kind, params, signal) =>
  get('discussionmap/' + kind, params, signal).then((data) => (kind === 'metric' ? data : list(data)))
