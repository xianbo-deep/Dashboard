<script setup>
import { computed, ref, reactive, watch, nextTick } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Search, RotateCcw, X, ArrowDownUp, ChevronRight, Inbox } from '@lucide/vue'
import { logs } from '@/api/monitor'
import { statusColor, num, shortDay } from '@/utils'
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
  访问信息: {
    visit_time: '访问时间',
    client_time: '客户端时间',
    visitor_id: '访客 ID',
    ip: 'IP 地址',
  },
  地理位置: { country: '国家 / 地区', region: '省份', city: '城市' },
  设备信息: { device: '设备', os: '系统', browser: '浏览器', user_agent: 'User Agent' },
  流量来源: { source: '来源', medium: '媒介', referer: '引用页' },
}
async function inspect(row) {
  selected.value = row
  await nextTick()
  drawer.value.showModal()
  drawer.value.scrollTop = 0
}
function pageChange(page, size) {
  router.replace({ query: { ...route.query, page, size } })
}
function shortPath(path) {
  return path?.replace(/^https?:\/\/[^/]+/, '') || '/'
}
function locationLabel(row) {
  return [...new Set([row.country, row.region, row.city].filter(Boolean))].join(' · ') || '—'
}
</script>
<template>
  <section class="card activity">
    <form class="filters" @submit.prevent="search">
      <div class="keyword">
        <Search />
        <input
          v-model="form.keyword"
          type="search"
          aria-label="搜索 IP、访客 ID 或路径"
          placeholder="IP、访客 ID 或路径"
        />
      </div>
      <select
        v-model="form.status"
        @change="$event.target.form.requestSubmit()"
        aria-label="状态码"
      >
        <option value="">全部状态码</option>
        <option v-for="code in statuses" :key="code">{{ code }}</option>
      </select>
      <div class="latency">
        <input
          type="number"
          min="0"
          step="1"
          v-model="form.latency"
          placeholder="耗时超过"
          aria-label="耗时超过毫秒"
        />
        <span>ms</span>
      </div>
      <button class="primary">搜索</button>
      <button type="button" class="btn" @click="reset">
        <RotateCcw />
        重置
      </button>
    </form>
    <State :source="table">
      <div v-if="rows.length" class="scroll logs">
        <table aria-label="访问记录">
          <thead>
            <tr>
              <th class="timestamp">访问时间</th>
              <th class="path">访问路径</th>
              <th class="code">状态码</th>
              <th
                class="duration"
                :aria-sort="!order ? 'none' : order === 1 ? 'ascending' : 'descending'"
              >
                <button
                  @click="order = order === 0 ? -1 : order === -1 ? 1 : 0"
                  title="本页排序"
                  class="row small-icon text"
                >
                  <span class="mobile-label">本页按</span>耗时
                  <ArrowDownUp v-if="!order" />
                  <span v-else>{{ order === 1 ? '↑' : '↓' }}</span>
                </button>
              </th>
              <th class="visitor">访客 IP / 地理位置</th>
              <th class="device">设备 / 浏览器</th>
              <th class="identifier">访客 ID</th>
              <th class="action" aria-label="详情"></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(row, i) in rows" :key="i" @click="inspect(row)">
              <td class="timestamp" :title="row.visit_time">
                <strong>{{ row.visit_time?.slice(11, 19) || row.visit_time || '—' }}</strong>
                <small v-if="row.visit_time?.length > 10">{{ row.visit_time.slice(0, 10) }}</small>
                <span v-if="row.visit_time?.length > 10" class="mobile-label">
                  {{ shortDay(row.visit_time) }}
                </span>
              </td>
              <td class="path">
                <strong class="truncate" :title="row.path">{{ shortPath(row.path) }}</strong>
              </td>
              <td class="code">
                <span class="pill" :class="statusColor(row.status)"
                  ><i class="dot" />{{ row.status }}</span
                >
              </td>
              <td class="duration" :class="{ orange: row.latency > 500 }">
                {{ num(row.latency) }} ms
              </td>
              <td class="visitor">
                <span class="truncate" :title="row.ip">{{ row.ip || '—' }}</span>
                <small class="truncate" :title="locationLabel(row)">{{ locationLabel(row) }}</small>
              </td>
              <td class="device">
                <span class="truncate">{{ row.os || row.device || '—' }}</span>
                <small class="truncate">{{ row.browser || '—' }}</small>
              </td>
              <td class="identifier" :title="row.visitor_id">
                <span class="truncate">{{ row.visitor_id || '—' }}</span>
              </td>
              <td class="action">
                <button class="icon" title="查看访问详情" :aria-label="'查看访问详情 ' + row.path">
                  <ChevronRight />
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <div v-else class="state">
        <Inbox />
        没有符合条件的访问日志
        <button
          v-if="query.keyword || query.latency || query.status || query.page > 1"
          class="link"
          @click="reset"
        >
          重置筛选并返回第一页
        </button>
      </div>
      <Pager v-if="table.data.total" :data="table.data" @change="pageChange" />
    </State>
    <dialog ref="drawer" aria-labelledby="log-title" @click.self="drawer.close()">
      <div v-if="selected">
        <header class="row spread">
          <h2 id="log-title">访问详情</h2>
          <button autofocus class="icon" aria-label="关闭详情" @click="drawer.close()">
            <X />
          </button>
        </header>
        <div class="request">
          <div class="row">
            <span class="pill" :class="statusColor(selected.status)">
              <i class="dot" />{{ selected.status }}
            </span>
            {{ num(selected.latency) }} ms
          </div>
          <strong>{{ selected.path || '—' }}</strong>
        </div>
        <section v-for="(group, name) in fields" :key="name">
          <h3>{{ name }}</h3>
          <dl>
            <template v-for="(label, field) in group" :key="field">
              <dt>{{ label }}</dt>
              <dd>{{ selected[field] || '—' }}</dd>
            </template>
          </dl>
        </section>
      </div>
    </dialog>
  </section>
</template>
<style scoped>
.activity {
  container-type: inline-size;
}
.filters {
  display: grid;
  grid-template-columns: 1fr 146px 146px 84px auto;
  gap: 12px;
  margin-bottom: 20px;
}
.filters > * {
  min-width: 0;
  height: 38px;
}
.filters input {
  width: 100%;
  height: 100%;
}
.keyword,
.latency {
  position: relative;
  color: var(--muted);
}
.keyword svg,
.latency span {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  pointer-events: none;
  font-size: 12px;
}
.keyword svg {
  left: 12px;
  width: 16px;
}
.keyword input {
  padding-left: 36px;
}
.latency span {
  right: 12px;
}
.latency input {
  padding-right: 36px;
}
table {
  table-layout: fixed;
}
th {
  background: var(--wash);
  border-bottom: 0;
  padding: 0 10px;
  height: 40px;
}
th:first-child {
  border-radius: 9px 0 0 9px;
}
th:last-child {
  border-radius: 0 9px 9px 0;
}
td {
  padding: 11px 10px;
}
td .truncate {
  max-width: 100%;
}
td small {
  display: block;
  margin-top: 1px;
}
tbody tr {
  cursor: pointer;
}
tbody tr:is(:hover, :focus-within) :is(.path strong, .icon) {
  color: var(--accent);
}
th.timestamp {
  width: 112px;
}
.timestamp {
  padding-left: 16px;
}
th.code {
  width: 84px;
}
.pill {
  gap: 6px;
  border-radius: 6px;
  padding: 3px 9px;
}
th.duration {
  width: 94px;
}
.duration button {
  height: 36px;
  gap: 5px;
  font: inherit;
}
th.visitor {
  width: 19%;
}
th.device {
  width: 14%;
}
th.identifier {
  width: 14%;
}
th.action {
  width: 46px;
}
.action {
  padding-inline: 2px 10px;
  color: var(--muted);
}
.action .icon {
  color: inherit;
}
.mobile-label {
  display: none;
}
dialog {
  width: min(100vw, 460px);
  max-width: 100vw;
  height: 100dvh;
  max-height: 100dvh;
  margin: 0 0 0 auto;
  border: 0;
  border-radius: 16px 0 0 16px;
  inset: 0;
  padding: 0;
  overscroll-behavior: contain;
}
dialog > div {
  min-height: 100%;
  padding: 0 var(--pad) var(--pad);
}
dialog header {
  position: sticky;
  top: 0;
  background: var(--card);
  padding: 16px 0;
}
.request {
  background: var(--wash);
  padding: 16px;
  border-radius: 12px;
  font-size: 13px;
  color: var(--sub);
}
.request strong {
  display: block;
  margin-top: 10px;
  font-size: 15px;
  overflow-wrap: anywhere;
  color: var(--text);
}
dialog section {
  padding: 20px 0;
}
dialog section + section {
  border-top: 1px solid var(--grid);
}
dl {
  display: grid;
  grid-template-columns: 90px 1fr;
  gap: 10px;
  margin: 12px 0 0;
  font-size: 13px;
}
dt {
  color: var(--muted);
}
dd {
  overflow-wrap: anywhere;
  margin: 0;
}
@container (max-width: 1040px) {
  .identifier {
    display: none;
  }
}
@container (max-width: 815px) {
  .device {
    display: none;
  }
  th.visitor {
    width: 161px;
  }
  .filters {
    grid-template-columns: 1fr 124px 122px auto auto;
    gap: 8px;
  }
}
@container (max-width: 675px) {
  .filters {
    grid-template-columns: 1fr 1fr;
    margin-bottom: 14px;
  }
  .keyword {
    grid-column: 1 / -1;
  }
  table,
  tbody,
  td,
  thead {
    display: block;
    min-width: 0;
    width: 100%;
    border: 0;
  }
  th,
  .visitor small,
  .timestamp small {
    display: none;
  }
  thead tr {
    display: flex;
    background: var(--wash);
    border-radius: 8px;
    justify-content: space-between;
    align-items: center;
    padding-inline: 9px;
  }
  .mobile-label,
  th.path,
  th.duration {
    display: inline;
    width: auto;
    height: auto;
    background: none;
    padding: 0;
  }
  tbody tr {
    display: grid;
    grid-template-columns: auto 1fr auto;
    gap: 8px;
    padding: 14px 0;
    border-bottom: 1px solid var(--grid);
    align-items: center;
  }
  tbody tr:last-child {
    border: 0;
  }
  tbody td {
    padding: 0;
    width: auto;
    font-size: 12px;
  }
  td.path {
    grid-column: 1/3;
    grid-row: 1;
    font-size: 14px;
  }
  td.code {
    grid-column: 3;
    grid-row: 1;
    text-align: right;
    padding-right: 26px;
  }
  td.action {
    grid-column: 3;
    grid-row: 1;
    justify-self: end;
    padding: 0;
  }
  .action .icon {
    width: 24px;
    height: 30px;
  }
  td.timestamp {
    display: flex;
    flex-direction: row-reverse;
    justify-content: flex-end;
    grid-row: 2;
    padding: 0;
    gap: 4px;
  }
  td.timestamp strong,
  td.timestamp,
  td.visitor {
    color: var(--muted);
    font-weight: 400;
  }
  td.visitor {
    grid-row: 2;
    text-align: center;
  }
  td.duration {
    grid-column: 3;
    grid-row: 2;
    text-align: right;
  }
}
@container (max-width: 325px) {
  .filters input,
  .filters select {
    font-size: 12px;
  }
  .filters select {
    padding: 0 6px;
  }
  .latency input {
    padding-left: 8px;
  }
  .latency input::-webkit-inner-spin-button {
    appearance: none;
  }
  tbody tr {
    gap: 6px;
  }
}
</style>
