<script setup>
import { resource } from '@/composables/resource'
import { performanceTrend, slowPages } from '@/api/monitor'
import State from '@/components/State.vue'
import Trend from '@/components/Trend.vue'
import Ranking from '@/components/Ranking.vue'
import { computed } from 'vue'
import { num } from '@/utils'
const trend = resource(performanceTrend),
  slow = resource(slowPages)
const summaries = computed(() => {
  const rows = trend.data || []
  if (!rows.length) return []
  return [
    ['最新均值', rows.at(-1), 'blue'],
    ['最高小时均值', rows.reduce((a, b) => (a.avg_delay > b.avg_delay ? a : b)), 'orange'],
    ['最低小时均值', rows.reduce((a, b) => (a.avg_delay < b.avg_delay ? a : b)), 'green'],
  ]
})
</script>
<template>
  <div class="split">
    <section class="card">
      <div class="bar">
        <h2>平均访问耗时</h2>
        <small>近 24 小时 · 每小时</small>
      </div>
      <State :source="trend" :empty="!trend.data?.length">
        <div class="samples">
          <div v-for="[label, row, tone] in summaries" :key="label">
            <small class="row"><i class="dot" :class="tone" />{{ label }}</small>
            <strong>
              {{ num(Math.round(row.avg_delay)) }}
              <span>ms</span>
            </strong>
            <small>{{
              String(row.time || row.date || '')
                .slice(5, 16)
                .replace('T', ' ')
                .replace('-', '/')
            }}</small>
          </div>
        </div>
        <Trend
          hour
          unit=" ms"
          :height="327"
          :data="trend.data"
          :series="[['avg_delay', '平均耗时']]"
        />
      </State>
    </section>
    <section class="card">
      <div class="bar">
        <h2>今日慢页面</h2>
        <small>按平均耗时排序 · 前 10</small>
      </div>
      <State :source="slow" :empty="!slow.data?.length">
        <Ranking :rows="slow.data" pages field="avg_delay" unit="ms" />
      </State>
    </section>
  </div>
</template>
<style scoped>
.samples {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  border-radius: 12px;
  background: var(--wash);
  padding: 17px 0;
  margin-bottom: 22px;
}
.samples > div {
  padding-inline: clamp(14px, 1.5vw, 28px);
}
.samples > div + div {
  border-left: 1px solid var(--line);
}
.samples strong {
  display: block;
  font-size: 28px;
  margin: 3px 0;
  letter-spacing: 0;
}
.samples span {
  font-weight: 450;
  color: var(--muted);
  font-size: 0.56em;
  letter-spacing: 0;
}
@media (max-width: 920px) {
  .samples small {
    font-size: 11px;
  }
  .samples strong {
    font-size: 20px;
  }
}
@media (max-width: 510px) {
  .samples > div {
    padding-inline: 3px;
    text-align: center;
  }
  .samples > div small {
    font-size: 10px;
    justify-content: center;
    gap: 4px;
  }
  .samples strong {
    font-size: 18px;
  }
}
@media (max-width: 360px) {
  .samples strong {
    font-size: 16px;
  }
  .samples .dot {
    display: none;
  }
}
</style>
