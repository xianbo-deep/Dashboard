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
import Range from '@/components/Range.vue'
import Ranking from '@/components/Ranking.vue'
use([MapChart, CanvasRenderer, TooltipComponent, VisualMapComponent, GeoComponent])
const china = useRoute().name === 'china-map'
const map = china ? 'china' : 'world'
const start = ref(isoDay(new Date(Date.now() - 6 * 86400000))),
  end = ref(isoDay()),
  zoom = ref(0)
const dates = ref([start.value, end.value])
const recent = computed(() => {
  const [from, to] = dates.value
  if (to !== isoDay() || from !== start.value || to !== end.value) return 0
  return 1 + (Date.parse(to) - Date.parse(from)) / 86400000
})
function setPeriod(days) {
  end.value = isoDay()
  start.value = isoDay(new Date(Date.now() - (days - 1) * 86400000))
  dates.value = [start.value, end.value]
}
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
const total = computed(() => stats.data?.reduce((sum, item) => sum + item.value, 0))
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
    textStyle: { color: ui.dark ? '#9dafce' : '#6c7b96' },
    inRange: {
      color: ui.dark ? ['#253e75', '#396ddd', '#81bbff'] : ['#c5dcff', '#769fff', '#225bed'],
    },
  },
  series: [
    {
      type: 'map',
      map,
      roam: true,
      scaleLimit: { min: 0.85, max: 8 },
      selectedMode: false,
      layoutCenter: ['50%', '45%'],
      layoutSize: china ? '100%' : '130%',
      aspectScale: 0.78,
      itemStyle: {
        areaColor: ui.dark ? '#273655' : '#e5ebf5',
        borderColor: ui.dark ? '#151e32' : '#fff',
        borderWidth: 0.8,
      },
      emphasis: { itemStyle: { areaColor: '#19c3ae' }, label: { show: false } },
      data: stats.data,
    },
  ],
}))
</script>
<template>
  <div class="stack">
    <div class="row spread wrap range">
      <div class="row">
        <Range :model-value="recent" @update:model-value="setPeriod" :days="[7, 15, 30]" />
        <small>北京时间</small>
      </div>
      <form class="row" @submit.prevent="dates = [start, end]">
        <input type="date" v-model="start" aria-label="开始日期" :max="end" required />
        <span class="muted">至</span>
        <input
          type="date"
          v-model="end"
          aria-label="结束日期"
          :min="start"
          :max="isoDay()"
          required
        />
        <button class="primary">查询</button>
      </form>
    </div>
    <div class="split">
      <section class="card globe">
        <div class="bar">
          <div class="row wrap">
            <h2>{{ china ? '省级地区' : '全球' }}访问分布</h2>
            <small v-if="stats.data?.length">共 {{ num(total) }} 次访问</small>
          </div>
          <button class="icon" title="重置视图" @click="zoom++"><RotateCcw /></button>
        </div>
        <State :source="base">
          <State :source="stats" :empty="!stats.data?.length">
            <v-chart
              :key="zoom"
              class="map"
              :class="{ world: !china }"
              :option="option"
              autoresize
            />
          </State>
        </State>
      </section>
      <section class="card standings">
        <div class="bar">
          <h2>地区排行</h2>
          <small v-if="stats.data?.length">共 {{ stats.data.length }} 个地区 · 按访问次数</small>
        </div>
        <State :source="stats" :empty="!stats.data?.length">
          <div class="regions" tabindex="0" role="region" aria-label="地区访问次数排行">
            <Ranking :rows="stats.data" field="value" label="label" />
          </div>
        </State>
      </section>
    </div>
  </div>
</template>
<style scoped>
.range {
  gap: 14px;
}
.standings {
  align-self: start;
}
.globe .bar {
  flex-wrap: nowrap;
  margin-bottom: 12px;
}
.globe .bar .row {
  gap: 4px 10px;
}
.map {
  display: block;
  width: 100%;
  height: auto;
  aspect-ratio: 1.12;
  min-height: 285px;
}
.map.world {
  aspect-ratio: 1.35;
  min-height: 0;
}
.globe > .state {
  min-height: 270px;
}
.regions {
  --rows: 12;
  max-height: calc(var(--rows) * 45px - 15px);
  overflow: auto;
  padding-right: 8px;
}
.regions :deep(.rank) {
  min-height: 30px;
}
.regions:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 4px;
}
@media (min-width: 881px) and (max-width: 1180px) {
  .regions {
    --rows: 9;
  }
}
@media (max-width: 760px) {
  form {
    gap: 6px;
    width: 100%;
  }
  .primary {
    padding-inline: 12px;
  }
  input {
    flex: 1;
    font-size: 12px;
    padding: 0 4px;
  }
}
</style>
