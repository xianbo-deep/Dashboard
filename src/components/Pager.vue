<script setup>
import { ChevronLeft, ChevronRight } from '@lucide/vue'
import { num } from '@/utils'
import { computed } from 'vue'
const props = defineProps({ data: Object })
const emit = defineEmits(['change'])
const pages = computed(() => Math.max(1, Math.ceil(props.data.total / props.data.page_size)))
function jump(e) {
  const page = Number(e.target.value)
  if (Number.isInteger(page) && page >= 1 && page <= pages.value && page !== props.data.page)
    emit('change', page, props.data.page_size)
  else e.target.value = props.data.page
}
</script>
<template>
  <div class="row wrap end pager">
    <span class="grow">共 {{ num(data.total) }} 条</span>
    <select
      aria-label="每页条数"
      :value="data.page_size"
      @change="emit('change', 1, Number($event.target.value))"
    >
      <option v-for="size in [10, 20, 50, 100]" :key="size" :value="size">{{ size }} 条 / 页</option>
    </select>
    <button
      class="icon"
      :disabled="data.page <= 1"
      @click="emit('change', data.page - 1, data.page_size)"
      title="上一页"
    >
      <ChevronLeft />
    </button>
    <input
      aria-label="页码"
      :value="data.page"
      @change="jump"
      @keydown.enter="$event.target.blur()"
      inputmode="numeric"
    />
    / {{ pages }}
    <button
      class="icon"
      :disabled="data.page >= pages"
      @click="emit('change', data.page + 1, data.page_size)"
      title="下一页"
    >
      <ChevronRight />
    </button>
  </div>
</template>
<style scoped>
.pager {
  margin-top: 16px;
  color: var(--muted);
  font-size: 12px;
  gap: 6px;
}
.pager input {
  padding: 0;
  text-align: center;
  width: 40px;
  color: var(--accent);
}
.pager select,
.pager input {
  height: 32px;
  font-size: 12px;
}
.pager select {
  padding: 0 5px;
}
</style>
