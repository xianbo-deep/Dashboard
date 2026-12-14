<script setup>
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import { getMap, registerMap, use } from 'echarts/core'
import { MapChart } from 'echarts/charts'
import { CanvasRenderer } from 'echarts/renderers'
import { TooltipComponent, VisualMapComponent, GeoComponent } from 'echarts/components'
import VChart from 'vue-echarts'
import { RotateCcw } from '@lucide/vue'
import { mapName, regionLabel } from '@/regions'
import { visitors } from '@/api/monitor'
import { isoDay, num } from '@/utils'
import { resource, ui } from '@/composables/resource'
import State from '@/components/State.vue'
import Ranking from '@/components/Ranking.vue'
use([MapChart, CanvasRenderer, TooltipComponent, VisualMapComponent, GeoComponent])
const china = useRoute().name === 'china-map'
const map = china ? 'china' : 'world'
const start = ref(isoDay(new Date(Date.now() - 6 * 86400000))),
  end = ref(isoDay()),
  zoom = ref(0)
const dates = ref([start.value, end.value])
const base = resource(async (signal) => {
  if (!getMap(map)) {
    const response = await fetch(import.meta.env.BASE_URL + 'maps/' + map + '.json', { signal })
    if (!response.ok) throw Error('底图不可用')
    registerMap(map, await response.json())
  }
  return true
})
function normalize(row) {
  if (!china) return mapName(row.country)
  return row.province.replace(/(壮族自治区|回族自治区|维吾尔自治区|自治区|特别行政区|省|市)$/, '')
}
const stats = resource(
  async (signal) => {
    const [from, to] = dates.value
    const data = await visitors(
      china,
      Date.parse(from + 'T00:00:00+08:00'),
      Date.parse(to + 'T23:59:59.999+08:00'),
      signal,
    )
    const totals = new Map()
    for (const row of data) {
      const name = normalize(row)
      totals.set(name, (totals.get(name) || 0) + row.visitors)
    }
    return Array.from(totals, ([name, value]) => ({
      name,
      value,
      label: china ? name : regionLabel(name),
    })).sort((a, b) => b.value - a.value)
  },
  [dates],
)
const option = computed(() => ({
  tooltip: {
    trigger: 'item',
    confine: true,
    renderMode: 'richText',
    formatter: (p) => regionLabel(p.name) + '  ' + num(p.value) + ' 次',
  },
  visualMap: {
    show: true,
    orient: 'horizontal',
    left: 'center',
    bottom: 2,
    min: 0,
    max: Math.max(1, stats.data?.[0]?.value || 0),
    text: ['高', '低'],
    textStyle: { color: ui.dark ? '#a2a6ad' : '#63666e' },
    inRange: { color: ui.dark ? ['#613922', '#bc5826', '#ff813c'] : ['#ffebd8', '#ffa370', '#ec5516'] },
  },
  series: [
    {
      type: 'map',
      map,
      roam: true,
      scaleLimit: { min: 0.85, max: 8 },
      selectedMode: false,
      layoutCenter: ['50%', '45%'],
      layoutSize: china ? '97%' : '149%',
      aspectScale: 0.78,
      itemStyle: {
        areaColor: ui.dark ? '#303236' : '#e8e9eb',
        borderColor: ui.dark ? '#191b1d' : '#fff',
        borderWidth: 0.8,
      },
      emphasis: { itemStyle: { areaColor: '#ffba73' }, label: { show: false } },
      data: stats.data,
    },
  ],
}))
</script>
<template>
  <div class="stack">
    <form class="row wrap" @submit.prevent="dates = [start, end]">
      <input type="date" v-model="start" aria-label="开始日期" :max="end" required />
      <span class="muted">至</span>
      <input type="date" v-model="end" aria-label="结束日期" :min="start" :max="isoDay()" required />
      <button class="primary">查询</button>
      <small>北京时间</small>
    </form>
    <div class="split">
      <section class="card">
        <div class="bar">
          <h2>{{ china ? '省级地区' : '全球' }}访问分布</h2>
          <button class="icon" title="重置视图" @click="zoom++"><RotateCcw /></button>
        </div>
        <State :source="base">
          <State :source="stats" :empty="!stats.data?.length">
            <v-chart :key="zoom" class="map" :class="{ world: !china }" :option="option" autoresize />
          </State>
        </State>
      </section>
      <section class="card">
        <div class="bar">
          <h2>地区排行</h2>
          <small>访问次数</small>
        </div>
        <State :source="stats" :empty="!stats.data?.length">
          <div class="regions"><Ranking :rows="stats.data" field="value" label="label" /></div>
        </State>
      </section>
    </div>
  </div>
</template>
<style scoped>
.map {
  height: clamp(370px, 39vw, 690px);
  width: 100%;
}
.map.world {
  height: auto;
  aspect-ratio: 1.55;
}
.regions {
  max-height: clamp(370px, 39vw, 690px);
  overflow: auto;
  padding-right: 8px;
}
@media (max-width: 760px) {
  .map {
    height: 300px;
  }
  input {
    font-size: 12px;
    padding: 0 4px;
  }
}
</style>
