<script setup>
import { computed, ref } from 'vue'
import { use } from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import { BarChart, LineChart } from 'echarts/charts'
import { GridComponent, LegendComponent, TooltipComponent } from 'echarts/components'
import VChart from 'vue-echarts'
import { shortDay, num } from '@/utils'
import { ui } from '@/composables/resource'
use([CanvasRenderer, BarChart, LineChart, GridComponent, LegendComponent, TooltipComponent])
const props = defineProps({
  data: Array,
  series: {
    type: Array,
    default: () => [
      ['pv', '浏览量 PV'],
      ['uv', '访客数 UV'],
    ],
  },
  hour: Boolean,
  averages: Boolean,
  bars: Boolean,
  unit: { type: String, default: '' },
  height: { type: Number, default: 270 },
})
const hidden = ref('')
const means = computed(() =>
  props.series.map(([key]) => {
    const values = props.data.map((d) => d[key]).filter(Number.isFinite)
    return values.length
      ? num(Math.round(values.reduce((sum, v) => sum + v, 0) / values.length))
      : '—'
  }),
)
const palette = computed(() =>
  ui.dark ? ['#739cff', '#38d5b8', '#c599ff'] : ['#326bff', '#0cbba5', '#9564f8'],
)
const option = computed(() => {
  const muted = ui.dark ? '#97a9c6' : '#62728e'
  const line = ui.dark ? '#2b3b59' : '#e0e8f4'
  const colors = palette.value
  return {
    animation: !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    animationDuration: 450,
    animationDurationUpdate: 280,
    color: colors,
    tooltip: {
      trigger: 'axis',
      confine: true,
      backgroundColor: ui.dark ? '#243652' : '#fff',
      textStyle: { color: ui.dark ? '#fff' : '#14243f', fontSize: 13 },
      borderWidth: 0,
      extraCssText: 'border-radius:12px;box-shadow:0 8px 30px #233e751c;padding:12px 16px',
      axisPointer: { lineStyle: { color: '#95afd8', type: 'dashed' } },
      valueFormatter: (v) => v?.toLocaleString() + props.unit,
    },
    legend: {
      show: props.series.length > 1 && !props.averages,
      selected: props.averages
        ? Object.fromEntries(props.series.map(([key, label]) => [label, key !== hidden.value]))
        : undefined,
      left: 0,
      top: 0,
      icon: 'circle',
      itemHeight: 8,
      itemWidth: 8,
      itemGap: 22,
      textStyle: { color: muted, fontSize: 12, fontFamily: 'Inter, "Noto Sans SC", sans-serif' },
    },
    grid: {
      left: 3,
      right: 20,
      top: props.series.length > 1 && !props.averages ? 47 : 14,
      bottom: 5,
      containLabel: true,
    },
    xAxis: {
      type: 'category',
      boundaryGap: props.bars,
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: { color: muted, margin: 15, hideOverlap: true, fontFamily: 'Inter,sans-serif' },
      data: props.data.map((i) =>
        props.hour ? String(i.time || i.date).slice(11, 16) : shortDay(i.date),
      ),
    },
    yAxis: {
      type: 'value',
      minInterval: 1,
      splitNumber: 4,
      splitLine: { lineStyle: { color: line, type: 'dashed' } },
      axisLabel: {
        color: muted,
        fontFamily: 'Inter,sans-serif',
        margin: 13,
        formatter: (n) =>
          n >= 1000 && !props.unit ? +(n / 1000).toFixed(1) + 'k' : n + props.unit,
      },
    },
    series: props.series.map(([key, name], i) => ({
      type: props.bars ? 'bar' : 'line',
      barMaxWidth: 30,
      barGap: '14%',
      name,
      smooth: 0.39,
      smoothMonotone: 'x',
      symbol: 'circle',
      showSymbol: props.data.length <= 8,
      symbolSize: (_, p) => (p.dataIndex === props.data.length - 1 ? 10 : 6),
      lineStyle: {
        width: 2.8,
        cap: 'round',
        shadowColor: colors[i] + '28',
        shadowBlur: 6,
        shadowOffsetY: 3,
      },
      itemStyle: props.bars
        ? { borderRadius: [6, 6, 0, 0], color: colors[i] }
        : { color: colors[i], borderColor: ui.dark ? '#151e32' : 'white', borderWidth: 1.5 },
      areaStyle: props.bars
        ? undefined
        : {
            color: {
              type: 'linear',
              x: 0,
              y: 0,
              x2: 0,
              y2: 1,
              colorStops: [
                { offset: 0, color: colors[i] + (i === 0 ? '54' : '45') },
                { offset: 1, color: colors[i] + '02' },
              ],
            },
          },
      data: props.data.map((d) => d[key]),
    })),
  }
})
</script>
<template>
  <div v-if="averages" class="means row">
    <button
      v-for="([key, label], i) in series"
      :key="key"
      class="row"
      :aria-pressed="key !== hidden"
      :title="(hidden === key ? '显示' : '隐藏') + label"
      @click="hidden = hidden === key ? '' : key"
    >
      <i class="dot" :style="{ color: palette[i] }"></i>
      日均{{ label.split(' ')[0] }}
      <b>{{ means[i] }}</b>
    </button>
  </div>
  <v-chart
    role="img"
    :aria-label="
      series
        .filter(([key]) => key !== hidden)
        .map(([, name]) => name)
        .join('、') + (bars ? '柱状图' : '折线图')
    "
    :style="{ height: height + 'px', width: '100%' }"
    :option="option"
    :update-options="{ replaceMerge: ['series'] }"
    autoresize
  />
</template>

<style scoped>
.means {
  gap: clamp(16px, 2vw, 38px);
  margin-bottom: 15px;
  flex-wrap: wrap;
}
.means button {
  color: var(--sub);
  font-size: 12px;
  gap: 8px;
}
.means .dot {
  width: 9px;
  height: 9px;
}
.means b {
  color: var(--text);
  font-size: 17px;
  letter-spacing: -0.03em;
}
.means [aria-pressed='false'] {
  opacity: 0.48;
}
@media (max-width: 600px) {
  .means {
    gap: 6px 15px;
    margin-bottom: 9px;
  }
  .means button {
    gap: 5px;
    font-size: 11px;
  }
  .means b {
    font-size: 14px;
  }
  .means .dot {
    width: 7px;
    height: 7px;
  }
}
</style>
