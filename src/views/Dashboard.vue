<script setup>
import { computed, ref } from 'vue'
import { ArrowUpRight, ChevronRight, RefreshCw, ChartNoAxesColumn, ChartLine } from '@lucide/vue'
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
    d.date === isoDay() && stats.value.pv != null
      ? { ...d, pv: stats.value.pv, uv: stats.value.uv }
      : d,
  ),
)
const chart = computed(() => (days.value === 7 ? rows.value : extra.data))
const total = computed(() => geo.data?.geo.reduce((sum, item) => sum + item.count, 0) || 0)
const bars = ref(false)
const regions = computed(() =>
  (geo.data?.geo || []).map((row) => ({
    ...row,
    share: total.value ? row.count / total.value : 0,
  })),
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
      <Metric label="今日浏览量" art="views" :value="stats.pv" :diff="diff('pv')" note="今日 PV" />
      <Metric
        label="今日访客数"
        art="visitors"
        :value="stats.uv"
        tone="var(--teal)"
        :diff="diff('uv')"
        note="今日 UV"
      />
      <Metric label="实时在线" art="signal" :value="stats.online_count" tone="var(--purple)">
        <span :class="status === '实时连接' ? 'green' : 'orange'" class="row live" role="status">
          <i class="dot"></i>
          {{ status }}
        </span>
        <span class="window">· 近 3 分钟</span>
      </Metric>
      <Metric
        label="累计访问日志"
        art="archive"
        :value="stats.total_log_count"
        tone="var(--orange)"
      >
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
          <Trend :data="chart" :height="274" :bars="bars" averages />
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
                <tr v-for="(item, i) in hot.data.list.slice(0, 6)" :key="item.path">
                  <td>
                    <router-link :to="detailRoute(item.path)" class="truncate" :title="item.path">
                      <span class="rank">{{ i + 1 }}</span>
                      {{ item.path }}
                    </router-link>
                  </td>
                  <td>
                    <div class="volume">
                      <span class="grow">
                        <i
                          :style="{
                            width: (100 * item.pv) / Math.max(1, hot.data.list[0].pv) + '%',
                          }"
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
  font-weight: 520;
}
.live .dot {
  box-shadow: 0 0 0 4px color-mix(in srgb, currentColor 12%, transparent);
  margin-left: 4px;
}
@media (prefers-reduced-motion: no-preference) {
  .live.green .dot {
    animation: signal 3.2s ease-out infinite;
  }
  @keyframes signal {
    0%,
    55%,
    100% {
      box-shadow: 0 0 0 4px color-mix(in srgb, currentColor 12%, transparent);
    }
    32% {
      box-shadow: 0 0 0 7px transparent;
    }
  }
}
.chart-mode button {
  height: 26px;
  padding: 4px 8px;
  display: grid;
  place-items: center;
}
.chart-mode svg {
  width: 16px;
  height: 16px;
}
.bar .link {
  font-size: 12px;
  color: var(--muted);
}
.bar .link:hover {
  color: var(--accent);
}
.traffic {
  display: flex;
  flex-direction: column;
}
.traffic :deep(.echarts) {
  min-height: 210px;
  flex: 1 0 auto;
}
.geography .bar {
  margin-bottom: 10px;
}
.traffic .bar {
  margin-bottom: 14px;
}
.geography .state,
.traffic .state {
  min-height: 280px;
}
.response {
  font-size: 13px;
  min-height: 55px;
  border-bottom: 1px solid var(--grid);
  gap: 14px;
}
.response:last-child {
  border: 0;
}
.response:hover {
  color: var(--accent);
}
.response .pill {
  font-weight: 610;
  padding: 3px 9px;
}
.lower .bar {
  margin-bottom: 17px;
}
.popular table {
  table-layout: fixed;
}
.popular td,
.popular th {
  text-align: right;
  padding: 10px;
}
.popular td {
  height: 49px;
}
.popular td:first-child,
.popular th:first-child {
  width: 43%;
  text-align: left;
}
.popular .truncate {
  max-width: 100%;
}
.rank {
  display: inline-block;
  color: var(--muted);
  width: 22px;
  text-align: center;
  line-height: 22px;
  border-radius: 7px;
  margin-right: 9px;
  font-size: 12px;
  background: var(--wash);
}
tr:nth-child(-n + 3) .rank {
  background: var(--tint);
  color: var(--accent);
}
.volume {
  display: flex;
  align-items: center;
  justify-content: end;
  gap: 10px;
}
.volume i {
  display: block;
  height: 5px;
  background: color-mix(in srgb, var(--brand) 78%, transparent);
  border-radius: 4px;
}
.volume strong {
  min-width: 45px;
}
@media (max-width: 1280px) {
  .volume .grow {
    display: none;
  }
  .popular td:first-child,
  .popular th:first-child {
    width: 39%;
  }
}
@media (min-width: 881px) and (max-height: 850px) {
  .traffic :deep(.echarts) {
    min-height: 204px;
    max-height: 257px;
  }
  .geography :deep(.map) {
    width: min(100%, 290px);
  }
}
@media (max-width: 1020px) {
  .window {
    display: none;
  }
  .popular td,
  .popular th {
    padding-inline: 6px;
  }
}
@media (max-width: 880px) {
  .window {
    display: inline;
  }
}
@media (max-width: 600px) {
  .traffic :deep(.echarts) {
    max-height: 200px;
    min-height: 186px;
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
    padding: 10px 6px;
  }
  .popular th:first-child,
  .popular td:first-child {
    width: 48%;
  }
  .popular :is(td, th):last-child {
    display: none;
  }
  .popular th:nth-child(3) {
    border-radius: 0 8px 8px 0;
  }
  .response {
    min-height: 48px;
  }
}
@media (max-width: 365px) {
  .window {
    display: none;
  }
  .traffic .bar {
    align-items: start;
  }
  .traffic .row {
    width: 100%;
    justify-content: space-between;
  }
}
</style>
