<script setup>
import { computed } from 'vue'
import { TrendingDown, TrendingUp } from '@lucide/vue'
import { num, pct } from '@/utils'
const props = defineProps({
  label: String,
  value: [Number, String],
  tone: String,
  icon: [Function, Object],
  series: Array,
  diff: Number,
  note: String,
})
const points = computed(() => {
  const vals = props.series || []
  const min = Math.min(...vals),
    span = Math.max(...vals) - min
  if (vals.length < 2 || !vals.every(Number.isFinite)) return ''
  return vals
    .map((v, i) => [(i * 98) / (vals.length - 1) + 1, span ? 34 - ((v - min) * 29) / span : 19])
    .map(([x, y], i, list) => {
      if (!i) return 'M' + x + ' ' + y
      const [px, py] = list[i - 1],
        dx = (x - px) * 0.4
      return 'C' + (px + dx) + ' ' + py + ' ' + (x - dx) + ' ' + y + ' ' + x + ' ' + y
    })
    .join(' ')
})
</script>
<template>
  <div
    class="card metric"
    :class="{ 'long-number': String(value).length > 6 }"
    :style="{ '--tone': tone }"
  >
    <div class="metric-title">
      <component :is="icon" />
      {{ label }}
    </div>
    <strong :title="String(value ?? '')" class="truncate">
      {{ typeof value === 'string' ? value : num(value) }}
    </strong>
    <div class="note" v-if="note || diff != null || $slots.default">
      <template v-if="diff != null">
        <b :class="diff < 0 ? 'red' : 'green'">
          <component :is="diff < 0 ? TrendingDown : TrendingUp" />
          <span>{{ pct(diff) }}</span>
        </b>
        较昨日
      </template>
      <slot v-else>{{ note }}</slot>
    </div>
    <svg v-if="points" class="spark" viewBox="0 0 100 45" aria-hidden="true">
      <defs>
        <linearGradient :id="'fade' + label" x1="0" y1="0" x2="0" y2="1">
          <stop stop-color="currentColor" stop-opacity=".23" />
          <stop offset="1" stop-color="currentColor" stop-opacity="0" />
        </linearGradient>
      </defs>
      <path :d="points + 'V45H1Z'" :fill="'url(#fade' + label + ')'" />
      <path :d="points" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" />
    </svg>
  </div>
</template>
<style scoped>
.spark {
  position: absolute;
  right: 9%;
  bottom: 3px;
  width: 29%;
  max-width: 106px;
  color: var(--tone, var(--brand));
}
.long-number .spark {
  display: none;
}
@media (max-width: 1080px) {
  .spark {
    display: none;
  }
}
</style>
