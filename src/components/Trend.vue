<script setup>
import { computed } from 'vue'
import { use } from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import { BarChart, LineChart } from 'echarts/charts'
import { GridComponent, LegendComponent, TooltipComponent } from 'echarts/components'
import VChart from 'vue-echarts'
import { shortDay } from '@/utils'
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
  bars: Boolean,
  unit: { type: String, default: '' },
  height: { type: Number, default: 270 },
})
const option = computed(() => {
  const muted = ui.dark ? '#a3a6ae' : '#6d7179',
    line = ui.dark ? '#303135' : '#e4e6e9'
  const colors = ui.dark ? ['#ff7636', '#78b6ff', '#48d6a3'] : ['#f16524', '#3984dd', '#12a87a']
  return {
    animationDuration: 450,
    animationDurationUpdate: 280,
    color: colors,
    tooltip: {
      trigger: 'axis',
      confine: true,
      backgroundColor: ui.dark ? '#27282b' : '#fff',
      textStyle: { color: ui.dark ? '#fff' : '#32334a', fontSize: 13 },
      borderWidth: 0,
      extraCssText: 'border-radius:9px;box-shadow:0 6px 24px #0002;padding:12px 16px',
      axisPointer: { lineStyle: { color: '#8e9096', type: 'dashed' } },
      valueFormatter: (v) => v?.toLocaleString() + props.unit,
    },
    legend: {
      show: props.series.length > 1,
      left: 0,
      top: 0,
      icon: 'circle',
      itemHeight: 8,
      itemWidth: 8,
      itemGap: 22,
      textStyle: { color: muted, fontSize: 12, fontFamily: 'Inter, "Noto Sans SC", sans-serif' },
    },
    grid: { left: 3, right: 20, top: props.series.length > 1 ? 47 : 16, bottom: 5, containLabel: true },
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
        formatter: (n) => (n >= 1000 && !props.unit ? +(n / 1000).toFixed(1) + 'k' : n + props.unit),
      },
    },
    series: props.series.map(([key, name], i) => ({
      type: props.bars ? 'bar' : 'line',
      barMaxWidth: 30,
      barGap: '14%',
      name,
      smooth: 0.28,
      smoothMonotone: 'x',
      symbol: 'circle',
      showSymbol: props.data.length <= 8,
      symbolSize: 7,
      lineStyle: { width: 2.5, cap: 'round' },
      itemStyle: props.bars
        ? { borderRadius: [4, 4, 0, 0] }
        : { color: colors[i], borderColor: ui.dark ? '#161719' : 'white', borderWidth: 1.7 },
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
                { offset: 0, color: colors[i] + (i === 0 ? '4a' : '29') },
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
  <v-chart
    :style="{ height: height + 'px', width: '100%' }"
    :option="option"
    :update-options="{ replaceMerge: ['series'] }"
    autoresize
  />
</template>
