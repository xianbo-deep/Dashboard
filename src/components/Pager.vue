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
  <div class="row wrap pager">
    <div class="row summary">
      <span>共 {{ num(data.total) }} 条</span>
      <select
        aria-label="每页条数"
        :value="data.page_size"
        @change="emit('change', 1, Number($event.target.value))"
      >
        <option v-for="size in [10, 20, 50, 100]" :key="size" :value="size">
          {{ size }} 条 / 页
        </option>
      </select>
    </div>
    <div class="row navigation">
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
        :style="{ width: Math.max(40, String(pages).length * 8 + 14) + 'px' }"
        @change="jump"
        @keydown.enter="$event.target.blur()"
        inputmode="numeric"
      />
      <span>/ {{ num(pages) }}</span>
      <button
        class="icon"
        :disabled="data.page >= pages"
        @click="emit('change', data.page + 1, data.page_size)"
        title="下一页"
      >
        <ChevronRight />
      </button>
    </div>
  </div>
</template>
<style scoped>
.pager {
  margin-top: 16px;
  color: var(--muted);
  font-size: 12px;
  gap: 10px 16px;
  white-space: nowrap;
}
.summary {
  flex: 1 0 auto;
  justify-content: space-between;
}
.navigation {
  flex: none;
  margin-left: auto;
  gap: 6px;
}
.pager input {
  padding: 0;
  text-align: center;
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
@media (max-width: 520px) {
  .summary {
    flex-basis: 100%;
  }
  .navigation {
    width: 100%;
    justify-content: center;
  }
  .navigation button:first-child {
    margin-right: auto;
  }
  .navigation button:last-child {
    margin-left: auto;
  }
  .navigation button:not(:disabled) {
    background: var(--wash);
  }
}
</style>
