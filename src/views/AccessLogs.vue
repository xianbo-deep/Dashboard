<script setup>
import { computed, ref, reactive, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Search, RotateCcw, X, ArrowDownUp, ChevronRight } from '@lucide/vue'
import { logs } from '@/api/monitor'
import { statusColor, num } from '@/utils'
import { resource } from '@/composables/resource'
import State from '@/components/State.vue'
import Pager from '@/components/Pager.vue'
const route = useRoute(),
  router = useRouter()
const form = reactive({ keyword: '', status: '', latency: '' })
const query = computed(() => ({
  keyword: String(route.query.keyword || ''),
  status: String(route.query.status || ''),
  latency: Number(route.query.latency) || '',
  page: Math.max(1, parseInt(route.query.page) || 1),
  pageSize: [10, 20, 50, 100].includes(+route.query.size) ? +route.query.size : 10,
}))
const statuses = computed(() =>
  [
    ...new Set(
      [
        '200',
        '201',
        '204',
        '301',
        '302',
        '304',
        '400',
        '401',
        '403',
        '404',
        '429',
        '500',
        '502',
        '503',
        query.value.status,
      ].filter(Boolean),
    ),
  ].sort(),
)
const selected = ref(),
  drawer = ref(),
  order = ref(0)
watch(
  query,
  (q) => {
    Object.assign(form, { keyword: q.keyword, status: q.status, latency: q.latency })
    order.value = 0
  },
  { immediate: true },
)
function search() {
  router.replace({
    query: {
      keyword: form.keyword.trim() || undefined,
      status: form.status || undefined,
      latency: form.latency || undefined,
      size: query.value.pageSize,
    },
  })
}
function reset() {
  Object.assign(form, { keyword: '', status: '', latency: '' })
  search()
}
const table = resource((signal) => logs(query.value, signal), [query])
const rows = computed(() => {
  const list = table.data?.list || []
  return order.value ? [...list].sort((a, b) => (a.latency - b.latency) * order.value) : list
})
const fields = {
  visit_time: '访问时间',
  client_time: '客户端时间',
  path: '访问页面',
  visitor_id: '访客 ID',
  ip: 'IP 地址',
  country: '国家 / 地区',
  region: '省份',
  city: '城市',
  device: '设备',
  os: '系统',
  browser: '浏览器',
  source: '来源',
  medium: '媒介',
  referer: '引用页',
  user_agent: 'User Agent',
}
function inspect(row) {
  selected.value = row
  drawer.value.showModal()
}
function pageChange(page, size) {
  router.replace({ query: { ...route.query, page, size } })
}
function shortPath(path) {
  return path?.replace(/^https?:\/\/[^/]+/, '') || '/'
}
</script>
<template>
  <section class="card">
    <form class="bar" @submit.prevent="search">
      <div class="row wrap filters">
        <input
          v-model="form.keyword"
          type="search"
          aria-label="搜索 IP、访客 ID 或路径"
          placeholder="IP、访客 ID 或路径"
        />
        <select v-model="form.status" @change="search" aria-label="状态码">
          <option value="">全部状态码</option>
          <option v-for="code in statuses" :key="code">{{ code }}</option>
        </select>
        <input
          type="number"
          min="0"
          step="1"
          v-model="form.latency"
          placeholder="耗时超过 (ms)"
          aria-label="耗时超过毫秒"
        />
      </div>
      <div class="row">
        <button class="primary">
          <Search />
          搜索
        </button>
        <button type="button" class="btn" @click="reset">
          <RotateCcw />
          重置
        </button>
      </div>
    </form>
    <State :source="table">
      <div v-if="rows.length" class="scroll logs">
        <table>
          <thead>
            <tr>
              <th>访问时间</th>
              <th>访问路径</th>
              <th>状态码</th>
              <th>
                <button
                  @click="order = order === 0 ? -1 : order === -1 ? 1 : 0"
                  title="本页排序"
                  class="row small-icon text"
                >
                  耗时
                  <ArrowDownUp v-if="!order" />
                  <span v-else>{{ order === 1 ? '↑' : '↓' }}</span>
                </button>
              </th>
              <th>访客 IP</th>
              <th>地理位置</th>
              <th>设备</th>
              <th>访客 ID</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="(row, i) in rows"
              :key="i"
              tabindex="0"
              @keydown.enter.self="inspect(row)"
              @click="inspect(row)"
            >
              <td>{{ row.visit_time }}</td>
              <td>
                <strong class="truncate" :title="row.path">{{ shortPath(row.path) }}</strong>
              </td>
              <td>
                <span class="pill" :class="statusColor(row.status)">{{ row.status }}</span>
              </td>
              <td :class="{ orange: row.latency > 500 }">{{ num(row.latency) }} ms</td>
              <td>{{ row.ip }}</td>
              <td>{{ [row.country, row.region, row.city].filter(Boolean).join(' · ') || '—' }}</td>
              <td>{{ [row.os, row.browser].filter(Boolean).join(' / ') || row.device || '—' }}</td>
              <td :title="row.visitor_id">{{ row.visitor_id?.slice(0, 10) }}</td>
              <td>
                <button class="icon" title="查看访问详情"><ChevronRight /></button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <div v-else class="state">没有符合条件的访问日志</div>
      <Pager v-if="table.data.total" :data="table.data" @change="pageChange" />
    </State>
    <dialog ref="drawer" @click.self="drawer.close()">
      <div v-if="selected">
        <div class="bar">
          <h2>访问详情</h2>
          <button class="icon" aria-label="关闭详情" @click="drawer.close()"><X /></button>
        </div>
        <div class="row">
          <span class="pill" :class="statusColor(selected.status)">{{ selected.status }}</span>
          {{ selected.latency }} ms
        </div>
        <dl>
          <template v-for="(label, field) in fields" :key="field">
            <dt>{{ label }}</dt>
            <dd>{{ selected[field] || '—' }}</dd>
          </template>
        </dl>
      </div>
    </dialog>
  </section>
</template>
<style scoped>
.filters input[type='number'] {
  width: 144px;
}
.filters input[type='search'] {
  width: 222px;
}
@media (min-width: 761px) {
  .logs th:last-child,
  .logs td:last-child {
    position: sticky;
    right: 0;
    background: var(--card);
  }
  .logs tr:hover td:last-child {
    background: var(--wash);
  }
}
tr {
  cursor: pointer;
}
td {
  padding: 9px 12px;
}
td .truncate {
  max-width: 200px;
}
dialog {
  width: min(92vw, 480px);
  height: 100dvh;
  max-height: 100dvh;
  margin: 0 0 0 auto;
  border-radius: 20px 0 0 20px;
  inset: 0;
}
dl {
  display: grid;
  grid-template-columns: 100px 1fr;
  gap: 20px 6px;
  margin-top: 28px;
  font-size: 13px;
}
dt {
  color: var(--muted);
}
dd {
  overflow-wrap: anywhere;
  margin: 0;
}
@media (max-width: 760px) {
  .filters input[type='search'] {
    width: 100%;
  }
  .filters > * {
    flex: auto;
  }
}
@media (max-width: 760px) {
  .logs table,
  .logs tbody,
  .logs td,
  .logs thead {
    display: block;
    min-width: 0;
    width: 100%;
    border: 0;
  }
  .logs th {
    display: none;
  }
  .logs th:nth-child(4) {
    display: block;
    border-radius: 9px;
    padding: 8px 10px;
  }
  .logs th button::before {
    content: '按';
  }
  .logs th button::after {
    content: '排序';
  }
  .logs tbody tr {
    display: grid;
    grid-template-columns: 1fr auto auto;
    gap: 7px 12px;
    padding: 14px 0;
    border-bottom: 1px solid var(--line);
    align-items: center;
  }
  .logs tbody td {
    padding: 0;
    font-size: 12px;
  }
  .logs td:first-child {
    grid-row: 2;
    color: var(--muted);
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .logs td:nth-child(2) {
    grid-row: 1;
    grid-column: 1/3;
  }
  .logs td:nth-child(2) strong {
    max-width: 100%;
    font-size: 14px;
  }
  .logs td:nth-child(3) {
    grid-row: 1;
    grid-column: 3;
    text-align: end;
  }
  .logs td:nth-child(4) {
    grid-row: 2;
    grid-column: 3;
    text-align: end;
  }
  .logs td:nth-child(5) {
    grid-row: 2;
    grid-column: 2;
    overflow: hidden;
    text-overflow: ellipsis;
    max-width: 26vw;
  }
  .logs td:nth-child(n + 6) {
    display: none;
  }
  .logs tbody tr:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: -2px;
  }
}
</style>
