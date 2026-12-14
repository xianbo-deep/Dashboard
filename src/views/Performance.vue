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
  const values = trend.data?.map((row) => row.avg_delay) || []
  if (!values.length) return []
  return [
    ['最新均值', values.at(-1)],
    ['最高小时均值', Math.max(...values)],
    ['最低小时均值', Math.min(...values)],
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
          <div v-for="[label, value] in summaries" :key="label">
            <small>{{ label }}</small>
            <strong>
              {{ num(Math.round(value)) }}
              <span>ms</span>
            </strong>
          </div>
        </div>
        <Trend hour unit=" ms" :height="327" :data="trend.data" :series="[['avg_delay', '平均耗时']]" />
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
  border-block: 1px solid var(--line);
  padding-block: 20px;
  margin-bottom: 22px;
}
.samples strong {
  display: block;
  font-size: clamp(23px, 2.1vw, 34px);
  margin-top: 4px;
  letter-spacing: -0.04em;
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
</style>
