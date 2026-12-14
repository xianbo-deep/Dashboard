<script setup>
import { ArrowDownRight, ArrowUpRight, Minus } from '@lucide/vue'
import { num, pct } from '@/utils'
import views from '@/assets/views.webp'
import visitors from '@/assets/visitors.webp'
import signal from '@/assets/signal.webp'
import archive from '@/assets/archive.webp'
const artwork = { views, visitors, signal, archive }
defineProps({
  label: String,
  value: [Number, String],
  tone: String,
  icon: [Function, Object],
  art: String,
  diff: Number,
  note: String,
})
</script>

<template>
  <div
    class="card metric"
    :class="{ illustrated: art }"
    :style="{ '--tone': tone, '--digits': String(value).length }"
  >
    <div class="metric-title">
      <component v-if="icon && !art" :is="icon" />
      {{ label }}
    </div>
    <strong
      :title="String(value ?? '')"
      class="truncate"
      :class="{ numeric: typeof value === 'number' }"
    >
      {{ typeof value === 'string' ? value : num(value) }}
    </strong>
    <div class="note" v-if="note || diff != null || $slots.default">
      <template v-if="Number.isFinite(diff)">
        <b class="pill" :class="diff < 0 ? 'red' : diff > 0 ? 'green' : 'muted'">
          <component :is="diff < 0 ? ArrowDownRight : diff > 0 ? ArrowUpRight : Minus" />
          <span>{{ pct(diff) }}</span>
        </b>
        较昨日
      </template>
      <slot v-else>{{ note }}</slot>
    </div>
    <img v-if="art" :src="artwork[art]" alt="" />
  </div>
</template>

<style scoped>
.metric {
  position: relative;
  overflow: hidden;
  container-type: inline-size;
  padding-block: clamp(18px, 1.4vw, 26px);
}
.metric-title {
  font-size: 14px;
  color: var(--sub);
  font-weight: 500;
}
.metric-title svg {
  color: var(--tone, var(--accent));
  width: 18px;
  height: 18px;
}
strong {
  display: block;
  --size: 32px;
  font-size: var(--size);
  font-weight: 650;
  line-height: 1.15;
  letter-spacing: 0;
  margin-top: 10px;
}
.illustrated strong {
  --size: min(16cqi, 35px);
  font-size: var(--size);
  line-height: calc(var(--size) * 1.15);
}
strong.numeric {
  font-size: min(132cqi / var(--digits), var(--size));
}
.illustrated strong.numeric {
  font-size: min(90cqi / var(--digits), var(--size));
}
.note {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  color: var(--muted);
  margin-top: 12px;
  min-height: 22px;
  flex-wrap: wrap;
  row-gap: 4px;
}
.pill {
  padding: 2px 6px 2px 4px;
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  gap: 2px;
}
.pill svg {
  width: 14px;
  height: 14px;
  stroke-width: 2.3;
}
img {
  position: absolute;
  right: 4%;
  top: 48%;
  transform: translateY(-50%);
  width: min(38cqi, 102px);
  filter: drop-shadow(0 10px 7px color-mix(in srgb, var(--tone, var(--brand)) 16%, transparent));
  pointer-events: none;
}
@media (prefers-reduced-motion: no-preference) and (hover: hover) {
  img {
    transition: transform 0.32s cubic-bezier(0.2, 0.9, 0.3, 1.4);
  }
  .illustrated:hover img {
    transform: translateY(-53%) rotate(-4deg);
  }
}
@container (max-width: 191px) {
  .note {
    font-size: 11px;
    gap: 6px;
  }
  .pill {
    font-size: 11px;
  }
  .metric-title {
    font-size: 13px;
  }
  img {
    right: 3%;
  }
}
@container (max-width: 160px) {
  .illustrated img {
    width: min(36cqi, 46px);
    top: 21px;
    right: 6px;
  }
  .illustrated strong {
    --size: 23px;
    margin-top: 11px;
  }
  .illustrated strong.numeric {
    font-size: min(132cqi / var(--digits), var(--size));
  }
}
@container (max-width: 128px) {
  .illustrated img {
    width: 32cqi;
    right: 5%;
  }
  .metric-title {
    font-size: 12px;
  }
  .note {
    gap: 4px;
  }
  .pill {
    padding-inline: 3px;
  }
}
@media (max-width: 760px) {
  .metric {
    padding: 15px;
  }
  .metric .note {
    margin-top: 6px;
  }
  strong {
    --size: 23px;
  }
}
@media (max-width: 500px) {
  .metric {
    padding: 14px 12px;
  }
  .metric-title {
    gap: 5px;
    font-size: 12px;
  }
  .metric-title svg {
    width: 14px;
  }
  .metric:not(.illustrated) {
    padding-inline: 10px;
  }
  .metric:not(.illustrated) strong {
    --size: min(23px, 26cqi);
  }
}
</style>
