<script setup>
import { resource } from '@/composables/resource'
import { sources } from '@/api/monitor'
import State from './State.vue'
const props = defineProps({ path: String, days: Number })
const info = resource(
  (signal) => sources(props.path, props.days, signal),
  [() => props.path, () => props.days],
)
</script>
<template>
  <State :source="info">
    <div class="duo">
      <div
        v-for="[name, field, label] in [
          ['来源地区', 'countries', 'country'],
          ['访问设备', 'devices', 'device'],
        ]"
        :key="field"
      >
        <b>{{ name }} · 相似路径前 3</b>
        <div v-for="(it, i) in info.data?.[field]" :key="i" class="row spread">
          <span>{{ it[label] || '未知' }}</span>
          <span class="ratio">{{ it.percent }}%</span>
        </div>
        <small v-if="!info.data?.[field]?.length">暂无数据</small>
      </div>
    </div>
  </State>
</template>
<style scoped>
.duo {
  padding: 14px;
  white-space: normal;
  overflow-wrap: anywhere;
  background: var(--wash);
  border-radius: 10px;
}
.row {
  margin-top: 6px;
}
.ratio {
  flex: none;
}
</style>
