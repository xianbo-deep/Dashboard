export const site = new URL(import.meta.env.VITE_SITE_URL || 'https://xbzhong.cn')
export function link(value) {
  if (!value) return
  try {
    const url = new URL(value, site)
    if (['http:', 'https:'].includes(url.protocol)) return url.href
  } catch {
    return
  }
}
export const num = (value) => (Number.isFinite(value) ? value.toLocaleString('zh-CN') : '—')
export const isoDay = (date = new Date()) =>
  date.toLocaleDateString('sv-SE', { timeZone: 'Asia/Shanghai' })
export const time = (value) =>
  new Date(value).toLocaleTimeString('zh-CN', { hour12: false, timeZone: 'Asia/Shanghai' })
export const shortDay = (value) => String(value).slice(5, 10).replace('-', '/')
export const pct = (ratio) => (Number.isFinite(ratio) ? (Math.abs(ratio) * 100).toFixed(1) + '%' : '—')
export const statusColor = (status) =>
  status >= 500 ? 'red' : status >= 400 ? 'orange' : status >= 300 ? 'blue' : 'green'
export const detailRoute = (path) => ({ name: 'PageDetail', query: { path } })
