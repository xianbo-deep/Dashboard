<script setup>
import { computed, ref, watch, onScopeDispose } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  Eye,
  UsersRound,
  Timer,
  Flame,
  Download,
  Copy,
  SquareArrowOutUpRight,
  ChevronDown,
  ChevronRight,
  ArrowDownUp,
  Check,
} from '@lucide/vue'
import { resource } from '@/composables/resource'
import { metrics, trend, rankings, paths } from '@/api/monitor'
import { link, num, detailRoute } from '@/utils'
import State from '@/components/State.vue'
import Metric from '@/components/Metric.vue'
import Range from '@/components/Range.vue'
import Pager from '@/components/Pager.vue'
import Trend from '@/components/Trend.vue'
import Ranking from '@/components/Ranking.vue'
import PathSources from '@/components/PathSources.vue'
const route = useRoute(),
  router = useRouter()
const days = computed({
  get: () => ([3, 7, 15, 30].includes(+route.query.days) ? +route.query.days : 15),
  set: (days) => update({ days, page: 1 }),
})
const filters = computed(() => ({
  days: days.value,
  path: String(route.query.search || ''),
  page: Math.max(1, parseInt(route.query.page) || 1),
  pageSize: [10, 20, 50, 100].includes(+route.query.size) ? +route.query.size : 10,
}))
const showAll = ref(false)
const draft = ref(filters.value.path),
  expanded = ref(null),
  sort = ref(''),
  ascending = ref(false),
  feedback = ref('')
function update(fields) {
  router.replace({ query: { ...route.query, ...fields } })
}
let timer
watch(
  () => filters.value.path,
  (v) => {
    draft.value = v
  },
)
watch(draft, () => {
  clearTimeout(timer)
  timer = setTimeout(search, 380)
})
function search() {
  clearTimeout(timer)
  const value = draft.value.trim()
  if (value !== filters.value.path) update({ search: value || undefined, page: 1 })
}
onScopeDispose(() => clearTimeout(timer))
const summary = resource((s) => metrics(days.value, s), [days])
const history = resource((s) => trend(days.value, s), [days])
const rank = resource((s) => rankings(days.value, s), [days])
const table = resource((s) => paths(filters.value, s), [filters])
watch(filters, () => {
  expanded.value = null
  sort.value = ''
})
const rows = computed(() => {
  const data = table.data?.list || []
  return sort.value
    ? [...data].sort((a, b) => (a[sort.value] - b[sort.value]) * (ascending.value ? 1 : -1))
    : data
})
function order(key) {
  ascending.value = sort.value === key ? !ascending.value : false
  sort.value = key
}
async function copy(text) {
  try {
    await navigator.clipboard.writeText(text)
    feedback.value = text
  } catch {
    feedback.value = '复制失败，请手动复制'
  }
  setTimeout(() => (feedback.value = ''), 2000)
}
function download() {
  const csv = rows.value.map(({ path, pv, uv, avgLatency }) => {
    const safe = /^[\s=+@-]/.test(path) ? "'" + path : path
    return ['"' + safe.replaceAll('"', '""') + '"', pv, uv, avgLatency].join(',')
  })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(
    new Blob(['\ufeff路径,浏览量,访客数,平均耗时(ms)\r\n' + csv.join('\r\n')], {
      type: 'text/csv;charset=utf-8',
    }),
  )
  a.download = 'Orbit-pages-' + table.data.page + '.csv'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
</script>
<template>
  <div class="stack">
    <div class="row spread wrap">
      <h2>页面表现</h2>
      <Range v-model="days" />
    </div>
    <State :source="summary">
      <div class="metrics">
        <Metric label="浏览量" :icon="Eye" :value="summary.data?.totalPV" />
        <Metric
          label="访客数"
          :icon="UsersRound"
          tone="var(--teal)"
          :value="summary.data?.totalUV"
        />
        <Metric
          label="平均耗时"
          :icon="Timer"
          tone="var(--purple)"
          :value="num(summary.data?.avgLatency) + ' ms'"
        />
        <Metric
          label="最热页面"
          :icon="Flame"
          tone="var(--orange)"
          :value="summary.data?.hotPage || '—'"
          class="hot"
        />
      </div>
    </State>
    <div class="split">
      <section class="card">
        <div class="bar"><h2>访问趋势</h2></div>
        <State :source="history" :empty="!history.data?.length">
          <Trend
            :data="history.data"
            :height="showAll && rank.data?.length > 6 ? 276 + (rank.data.length - 6) * 44 : 276"
            class="history"
          />
        </State>
      </section>
      <section class="card">
        <div class="bar">
          <h2>页面排行</h2>
          <button v-if="rank.data?.length > 6" class="link" @click="showAll = !showAll">
            {{ showAll ? '收起' : '全部 ' + rank.data.length + ' 项' }}
          </button>
          <small v-else>浏览量</small>
        </div>
        <State :source="rank" :empty="!rank.data?.length">
          <Ranking :rows="showAll ? rank.data : rank.data.slice(0, 6)" field="pv" pages />
        </State>
      </section>
    </div>
    <section class="card">
      <div class="bar">
        <h2>页面明细</h2>
        <div class="row tools">
          <input
            type="search"
            placeholder="搜索路径…"
            v-model="draft"
            @keydown.enter="search"
            aria-label="搜索路径"
          />
          <button class="btn" @click="download" :disabled="!rows.length">
            <Download />
            导出本页
          </button>
        </div>
      </div>
      <small v-if="feedback === '复制失败，请手动复制'" role="alert">{{ feedback }}</small>
      <State :source="table">
        <div v-if="rows.length" class="scroll paths">
          <table>
            <thead>
              <tr>
                <th>路径</th>
                <th
                  v-for="[key, label] in [
                    ['pv', '浏览量'],
                    ['uv', '访客数'],
                    ['avgLatency', '平均耗时'],
                  ]"
                  :key="key"
                >
                  <button class="row small-icon text" title="本页排序" @click="order(key)">
                    {{ label }}
                    <ArrowDownUp v-if="sort !== key" />
                    <span v-else>{{ ascending ? '↑' : '↓' }}</span>
                  </button>
                </th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              <template v-for="item in rows" :key="item.path">
                <tr class="item">
                  <td>
                    <div class="row">
                      <button
                        class="icon"
                        title="相似路径来源"
                        :aria-expanded="expanded === item.path"
                        @click="expanded = expanded === item.path ? null : item.path"
                      >
                        <component :is="expanded === item.path ? ChevronDown : ChevronRight" />
                      </button>
                      <router-link :to="detailRoute(item.path)" class="truncate" :title="item.path">
                        {{ item.path }}
                      </router-link>
                    </div>
                  </td>
                  <td data-label="浏览量">{{ num(item.pv) }}</td>
                  <td data-label="访客数">{{ num(item.uv) }}</td>
                  <td data-label="耗时">{{ num(item.avgLatency) }} ms</td>
                  <td>
                    <div class="row">
                      <button class="icon" title="复制路径" @click="copy(item.path)">
                        <Check v-if="feedback === item.path" />
                        <Copy v-else />
                      </button>
                      <a
                        class="icon"
                        title="打开页面"
                        :href="link(item.path)"
                        target="_blank"
                        rel="noopener"
                      >
                        <SquareArrowOutUpRight />
                      </a>
                      <router-link class="link" :to="detailRoute(item.path)">详情</router-link>
                    </div>
                  </td>
                </tr>
                <tr v-if="expanded === item.path">
                  <td colspan="5"><PathSources :path="item.path" :days="days" /></td>
                </tr>
              </template>
            </tbody>
          </table>
        </div>
        <div v-else class="state">未找到页面</div>
        <Pager
          v-if="table.data.total"
          :data="table.data"
          @change="(page, size) => update({ page, size })"
        />
      </State>
    </section>
  </div>
</template>
<style scoped>
.metrics .hot :deep(strong) {
  font-size: 16px;
  line-height: 1.45;
  letter-spacing: 0;
}
.tools {
  min-width: 0;
}
.tools input {
  flex: 1;
  width: 195px;
}
.paths th button {
  font: inherit;
}
@media (max-width: 520px) {
  .tools {
    width: 100%;
  }
  .tools .btn {
    padding-inline: 10px;
  }
  .metrics .hot :deep(strong) {
    font-size: 14px;
  }
}
td .row {
  gap: 5px;
}
td .icon {
  height: 25px;
  width: 25px;
}
td svg {
  width: 15px;
}
@media (max-width: 760px) {
  .history {
    max-height: 260px;
  }
  .paths table,
  .paths tbody,
  .paths tr,
  .paths td {
    display: block;
    width: 100%;
    min-width: 0;
    border: 0;
  }
  .paths table {
    white-space: normal;
  }
  .paths thead {
    display: block;
    background: var(--wash);
    border-radius: 9px;
  }
  .paths thead tr {
    display: flex;
    justify-content: space-around;
  }
  .paths th:first-child,
  .paths th:last-child {
    display: none;
  }
  .paths th {
    padding: 8px 0;
  }
  .paths .item {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    border-bottom: 1px solid var(--line);
    padding: 12px 0;
    gap: 6px;
  }
  .paths .item td {
    padding: 0;
  }
  .paths .item td:first-child {
    grid-column: 1 / -1;
    grid-row: 1;
    padding-right: 90px;
  }
  .paths .item td:last-child {
    grid-column: 1 / -1;
    grid-row: 1;
    justify-self: end;
    width: auto;
  }
  .paths .item td:last-child .row {
    justify-content: end;
  }
  .paths .item a.truncate {
    max-width: none;
  }
  .paths td[data-label] {
    grid-row: 2;
    font-size: 12px;
    text-align: center;
  }
  .paths td[data-label]:before {
    content: attr(data-label);
    color: var(--muted);
    display: block;
    font-size: 11px;
  }
  .paths .item td .row {
    gap: 2px;
  }
}
</style>
