<script setup>
import { num, detailRoute } from '@/utils'
import { computed } from 'vue'
const props = defineProps({
  rows: Array,
  field: String,
  label: String,
  unit: { type: String, default: '' },
  pages: Boolean,
})
const max = computed(() => Math.max(1, ...props.rows.map((row) => row[props.field])))
</script>
<template>
  <div class="ranking">
    <div v-for="(row, i) in rows" :key="i" class="rank">
      <span class="pos">{{ String(i + 1).padStart(2, '0') }}</span>
      <div class="grow">
        <div class="row">
          <router-link
            v-if="pages"
            :to="detailRoute(row.path)"
            class="grow truncate"
            :title="row.path"
          >
            {{ row.path }}
          </router-link>
          <span class="grow truncate" v-else>{{ row[label] || '未知' }}</span>
          <b>{{ num(row[field]) }} {{ unit }}</b>
        </div>
        <div class="track"><div :style="{ width: (100 * row[field]) / max + '%' }"></div></div>
      </div>
    </div>
  </div>
</template>
<style scoped>
.ranking {
  display: grid;
  gap: 15px;
}
.rank {
  display: flex;
  align-items: center;
  gap: 14px;
  font-size: 13px;
  min-width: 0;
}
.pos {
  background: var(--wash);
  border-radius: 8px;
  text-align: center;
  width: 28px;
  line-height: 28px;
  font-weight: 600;
  font-size: 12px;
  color: var(--muted);
}
.rank:nth-child(-n + 3) .pos {
  background: var(--tint);
  color: var(--accent);
}
a:hover {
  color: var(--accent);
}
.track {
  height: 4px;
  background: var(--wash);
  border-radius: 4px;
  margin-top: 6px;
}
.track div {
  height: 100%;
  background: linear-gradient(90deg, var(--brand), #82b0ff);
  border-radius: inherit;
}
</style>
