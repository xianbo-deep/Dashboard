<script setup>
import { ref, computed } from 'vue'
import { num, pct } from '@/utils'
import { coordinates, regionLabel } from '@/regions'
const props = defineProps({ regions: Array, total: Number })
const active = ref(null)
const markers = computed(() =>
  props.regions
    .map((r, i) => {
      const coords = coordinates(r.country)
      if (!coords) return null
      const [lon, lat] = coords
      return {
        i,
        left: ((lon + 180) / 360) * 100 + '%',
        top: ((84 - lat) / 142) * 100 + '%',
        size: 6 + Math.sqrt(r.share) * 10,
      }
    })
    .filter(Boolean),
)
</script>
<template>
  <div class="map">
    <div class="land"></div>
    <span
      v-for="pt in markers"
      :key="pt.i"
      class="marker"
      :class="{ dim: active !== null && active !== pt.i }"
      :style="{ left: pt.left, top: pt.top, width: pt.size + 'px' }"
      @mouseenter="active = pt.i"
      @mouseleave="active = null"
      :title="regions[pt.i].country + ' · ' + num(regions[pt.i].count)"
    ></span>
  </div>
  <div class="scale row">
    <span class="grow">累计访问量 · 前五地区</span>
    <b>{{ num(total) }}</b>
  </div>
  <div
    class="region row"
    v-for="(item, i) in regions"
    :key="item.country"
    @mouseenter="active = i"
    @mouseleave="active = null"
    :class="{ current: active === i }"
  >
    <span class="country truncate" :title="item.country">{{
      regionLabel(item.country) || '未知'
    }}</span>
    <div class="track grow"><i :style="{ width: item.share * 100 + '%' }" /></div>
    <span class="count">{{ num(item.count) }}</span>
    <span class="percent">{{
      item.share > 0 && item.share < 0.001 ? '<0.1%' : pct(item.share)
    }}</span>
  </div>
</template>
<style scoped>
.map {
  position: relative;
  aspect-ratio: 576/228;
  width: min(100%, 368px);
  margin: 0 auto 8px;
}
.land {
  position: absolute;
  inset: 0;
  background: linear-gradient(
    155deg,
    var(--map) 10%,
    color-mix(in srgb, var(--map) 66%, var(--accent)),
    var(--map)
  );
  mask: url(../assets/world-dots.png) center/100% 100% no-repeat;
}
.marker {
  position: absolute;
  aspect-ratio: 1;
  transform: translate(-50%, -50%);
  border-radius: 50%;
  background: var(--brand);
  border: 1.5px solid var(--card);
  box-shadow:
    0 0 0 4px #3578ff30,
    0 0 0 8px #3578ff10;
  transition: opacity 0.16s;
}
.dim {
  opacity: 0.25;
}
.region.current {
  color: var(--accent);
}
.scale {
  font-size: 12px;
  color: var(--muted);
  margin: 12px 0 6px;
  justify-content: space-between;
}
.scale b {
  font-weight: 500;
}
.region {
  font-size: 13px;
  min-height: 29px;
  gap: 12px;
}
.country {
  width: 21%;
}
.track {
  height: 6px;
  background: var(--wash);
  border-radius: 6px;
  overflow: hidden;
}
.track i {
  display: block;
  height: 100%;
  background: linear-gradient(90deg, var(--brand), #78abff);
  border-radius: inherit;
}
.count {
  text-align: right;
  min-width: 18%;
  font-weight: 510;
}
.percent {
  color: var(--muted);
  width: 52px;
  text-align: right;
  font-size: 12px;
}
@media (max-width: 400px) {
  .region {
    gap: 7px;
    font-size: 12px;
  }
  .country {
    width: 24%;
  }
}
</style>
