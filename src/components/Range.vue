<script setup>
const model = defineModel()
defineProps({ days: { type: Array, default: () => [3, 7, 15, 30] } })
</script>
<template>
  <div class="segments">
    <button
      v-for="d in days"
      :key="d"
      :class="{ selected: model === d }"
      :aria-pressed="model === d"
      @click="model = d"
    >
      {{ d ? d + ' 天' : '全部' }}
    </button>
  </div>
</template>
