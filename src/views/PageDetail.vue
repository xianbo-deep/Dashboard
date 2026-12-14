<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowLeft, ArrowUpRight, Eye, UsersRound } from '@lucide/vue'
import { detail } from '@/api/monitor'
import { link } from '@/utils'
import { resource } from '@/composables/resource'
import State from '@/components/State.vue'
import Metric from '@/components/Metric.vue'
import Trend from '@/components/Trend.vue'
import Ranking from '@/components/Ranking.vue'
const route = useRoute(),
  router = useRouter()
const path = computed(() => String(route.query.path || '/'))
const load = (kind) => resource((s) => detail(kind, path.value, s), [path])
const stats = load('metric'),
  history = load('trend')
const panels = [
  ['来源地区', 'country', load('source')],
  ['访问设备', 'device', load('device')],
]
function back() {
  if (window.history.state?.back) router.back()
  else router.replace('/pages')
}
</script>
<template>
  <div class="stack">
    <div class="row">
      <button class="btn" @click="back">
        <ArrowLeft />
        返回
      </button>
      <a class="link grow" :href="link(path)" :title="path" target="_blank" rel="noopener">
        <span class="truncate">{{ path }}</span>
        <ArrowUpRight />
      </a>
    </div>
    <State :source="stats">
      <div class="duo totals">
        <Metric label="累计浏览量" :value="stats.data?.pv" :icon="Eye" />
        <Metric label="累计访客数" :icon="UsersRound" :value="stats.data?.uv" tone="var(--teal)" />
      </div>
    </State>
    <section class="card">
      <div class="bar">
        <h2>访问趋势</h2>
        <small>近 24 小时 · 每小时</small>
      </div>
      <State :source="history" :empty="!history.data?.length"
        ><Trend hour :data="history.data"
      /></State>
    </section>
    <div class="duo">
      <section class="card" v-for="[name, field, source] in panels" :key="field">
        <div class="bar">
          <h2>{{ name }}</h2>
          <small>累计访问量</small>
        </div>
        <State :source="source" :empty="!source.data?.length">
          <Ranking :rows="source.data" field="count" :label="field" />
        </State>
      </section>
    </div>
  </div>
</template>

<style scoped>
.totals {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}
</style>
