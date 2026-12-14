<script setup>
import { computed, ref } from 'vue'
import {
  Eye,
  UsersRound,
  Radio,
  Database,
  ArrowUpRight,
  ChevronRight,
  RefreshCw,
  ChartNoAxesColumn,
  ChartLine,
  FileText,
  House,
} from '@lucide/vue'
import Metric from '@/components/Metric.vue'
import Trend from '@/components/Trend.vue'
import Range from '@/components/Range.vue'
import RegionMap from '@/components/RegionMap.vue'
import State from '@/components/State.vue'
import { resource } from '@/composables/resource'
import { useLive } from '@/composables/live'
import { historyTrend, insights, trend, paths } from '@/api/monitor'
import { num, time, isoDay, statusColor, detailRoute } from '@/utils'
const { stats, status, snapshot } = useLive()
const days = ref(7)
const week = resource(historyTrend)
const extra = resource((signal) => (days.value === 7 ? null : trend(days.value, signal)), [days])
const visible = computed(() => (days.value === 7 ? week : extra))
const geo = resource(insights)
const hot = resource((signal) => paths({ page: 1, pageSize: 6, days: 7 }, signal))
const rows = computed(() =>
  (week.data || []).map((d) =>
    d.date === isoDay() && stats.value.pv != null ? { ...d, pv: stats.value.pv, uv: stats.value.uv } : d,
  ),
)
const chart = computed(() => (days.value === 7 ? rows.value : extra.data))
const total = computed(() => geo.data?.geo.reduce((sum, item) => sum + item.count, 0) || 0)
const bars = ref(false)
const regions = computed(() =>
  (geo.data?.geo || []).map((row) => ({ ...row, share: total.value ? row.count / total.value : 0 })),
)
function logTime(value) {
  const date = isoDay(new Date(value))
  return date === isoDay()
    ? time(value)
    : date.slice(5).replace('-', '/') + ' ' + time(value).slice(0, 5)
}
function diff(key) {
  const yesterday = rows.value.at(-2)
  if (
    yesterday?.date === isoDay(new Date(Date.now() - 86400000)) &&
    yesterday[key] > 0 &&
    stats.value[key] != null
  )
    return stats.value[key] / yesterday[key] - 1
  return stats.value[key + '_percent']
}
</script>
<template>
  <div class="stack">
    <div v-if="snapshot.error" class="row orange">
      概览数据更新失败，部分指标可能已过期。
      <button class="link" @click="snapshot.load">
        <RefreshCw />
        重试
      </button>
    </div>
    <div class="metrics">
      <Metric
        label="今日浏览量"
        :icon="Eye"
        :value="stats.pv"
        :diff="diff('pv')"
        :series="rows.map((r) => r.pv)"
        note="今日 PV"
      />
      <Metric
        label="今日访客数"
        :icon="UsersRound"
        :value="stats.uv"
        tone="var(--blue)"
        :diff="diff('uv')"
        :series="rows.map((r) => r.uv)"
        note="今日 UV"
      />
      <Metric label="实时在线" :icon="Radio" :value="stats.online_count" tone="var(--green)">
        <span :class="status === '实时连接' ? 'green' : 'orange'" class="row live">
          <i class="dot"></i>
          {{ status }}
        </span>
        <span class="window">· 近 3 分钟</span>
      </Metric>
      <Metric label="累计访问日志" :icon="Database" :value="stats.total_log_count" tone="var(--orange)">
        <router-link class="row small-icon" to="/logs">
          {{ snapshot.updated ? time(snapshot.updated) + ' 更新' : '查看日志' }}
          <ArrowUpRight />
        </router-link>
      </Metric>
    </div>

    <div class="split">
      <section class="card traffic">
        <div class="bar">
          <h2>流量趋势</h2>
          <div class="row">
            <div class="segments chart-mode">
              <button
                title="折线图"
                :class="{ selected: !bars }"
                :aria-pressed="!bars"
                @click="bars = false"
              >
                <ChartLine />
              </button>
              <button
                title="柱状图"
                :class="{ selected: bars }"
                :aria-pressed="bars"
                @click="bars = true"
              >
                <ChartNoAxesColumn />
              </button>
            </div>
            <Range v-model="days" :days="[7, 15, 30]" />
          </div>
        </div>
        <State :source="visible" :empty="!chart?.length">
          <Trend :data="chart" :height="290" :bars="bars" />
        </State>
      </section>
      <section class="card geography">
        <div class="bar">
          <h2>访客来源</h2>
          <router-link class="link" to="/map/world">
            查看地图
            <ArrowUpRight />
          </router-link>
        </div>
        <State :source="geo" :empty="!total"><RegionMap :regions="regions" :total="total" /></State>
      </section>
    </div>
    <div class="split lower">
      <section class="card">
        <div class="bar">
          <div class="row">
            <h2>热门页面</h2>
            <small>近 7 天</small>
          </div>
          <router-link to="/pages?days=7" class="link">
            查看全部
            <ChevronRight />
          </router-link>
        </div>
        <State :source="hot" :empty="!hot.data?.list.length">
          <div class="scroll popular">
            <table>
              <thead>
                <tr>
                  <th>页面路径</th>
                  <th>浏览量 PV</th>
                  <th>访客数 UV</th>
                  <th>平均耗时</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="item in hot.data.list.slice(0, 6)" :key="item.path">
                  <td>
                    <router-link :to="detailRoute(item.path)" class="truncate" :title="item.path">
                      <component class="file" :is="item.path === '/' ? House : FileText" />
                      {{ item.path }}
                    </router-link>
                  </td>
                  <td>
                    <div class="volume">
                      <span class="grow">
                        <i
                          :style="{ width: (100 * item.pv) / Math.max(1, hot.data.list[0].pv) + '%' }"
                        />
                      </span>
                      <strong>{{ num(item.pv) }}</strong>
                    </div>
                  </td>
                  <td>{{ num(item.uv) }}</td>
                  <td>{{ num(item.avgLatency) }} ms</td>
                </tr>
              </tbody>
            </table>
          </div>
        </State>
      </section>
      <section class="card">
        <div class="bar">
          <h2>最近响应</h2>
          <small class="grow">非 200</small>
          <router-link to="/logs" class="link">
            访问日志
            <ChevronRight />
          </router-link>
        </div>
        <State :source="geo" :empty="!geo.data?.logs.length" message="暂无非 200 响应">
          <router-link
            class="response row"
            v-for="(log, i) in geo.data.logs"
            :key="i"
            :to="{ path: '/logs', query: { status: log.status } }"
          >
            <span class="pill" :class="statusColor(log.status)">{{ log.status }}</span>
            <span class="truncate grow" :title="log.path">{{ log.path }}</span>
            <small :title="log.time">{{ logTime(log.time) }}</small>
          </router-link>
        </State>
      </section>
    </div>
  </div>
</template>

<style scoped>
.live {
  gap: 7px;
}
.live .dot {
  box-shadow: 0 0 0 4px color-mix(in srgb, currentColor 12%, transparent);
  margin-left: 3px;
}
.chart-mode button {
  padding: 4px 8px;
  height: 26px;
  display: grid;
  place-items: center;
}
.chart-mode svg {
  width: 16px;
  height: 16px;
}
.traffic {
  display: flex;
  flex-direction: column;
}
.traffic :deep(.echarts) {
  min-height: 270px;
  flex: 1;
}
.traffic .bar {
  margin-bottom: 9px;
}
.geography .bar {
  margin-bottom: 6px;
}
.geography .state,
.traffic .state {
  min-height: 280px;
}
.response {
  font-size: 13px;
  padding: 13px 0;
  border-bottom: 1px solid var(--grid);
  gap: 14px;
}
.response:last-child {
  border: 0;
}
.response:hover {
  color: var(--accent);
}
.response small {
  font-variant-numeric: tabular-nums;
}
.response .pill {
  font-weight: 570;
}
.lower .bar {
  margin-bottom: 10px;
}
.popular table {
  table-layout: fixed;
}
.popular td,
.popular th {
  text-align: right;
  padding: 12px 8px;
}
.popular td:first-child,
.popular th:first-child {
  width: 46%;
  text-align: left;
  padding-left: 0;
}
.popular td:last-child,
.popular th:last-child {
  padding-right: 0;
}
.popular .truncate {
  max-width: 100%;
}
.popular .file {
  width: 15px;
  height: 15px;
  color: var(--muted);
  margin-right: 9px;
  vertical-align: -3px;
}
.volume {
  display: flex;
  align-items: center;
  justify-content: end;
  position: relative;
  padding: 2px 0;
  gap: 12px;
}
.volume i {
  display: block;
  height: 4px;
  background: color-mix(in srgb, var(--brand) 80%, transparent);
  border-radius: 3px;
}
.volume strong {
  min-width: 48px;
}
.response {
  min-height: 54px;
}
.lower .card:last-child .bar {
  margin-bottom: 22px;
}
@media (max-width: 1100px) {
  .volume .grow {
    display: none;
  }
  .lower .card:last-child .bar {
    margin-bottom: 14px;
  }
}
@media (min-width: 921px) and (max-height: 850px) {
  .traffic :deep(.echarts) {
    min-height: 240px;
    max-height: 265px;
  }
  .geography :deep(.map) {
    width: min(100%, 290px);
  }
}
@media (max-width: 1100px) {
  .popular td:first-child,
  .popular th:first-child {
    width: 38%;
  }
  .popular .file {
    display: none;
  }
}
@media (max-width: 760px) {
  .traffic :deep(.echarts) {
    max-height: 245px;
    min-height: 210px;
  }
  .traffic .row {
    gap: 5px;
  }
  .chart-mode button {
    padding: 4px 6px;
  }
  .popular td,
  .popular th {
    font-size: 12px;
    padding: 10px 4px;
  }
  .popular th:first-child,
  .popular td:first-child {
    width: 48%;
  }
  .popular :is(td, th):last-child {
    display: none;
  }
  .popular :is(td, th):nth-child(3) {
    padding-right: 0;
  }
}
@media (max-width: 365px) {
  .window {
    display: none;
  }
  .live {
    white-space: nowrap;
  }
}
</style>
