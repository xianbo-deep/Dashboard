<script setup>
import { ref, computed } from 'vue'
import { link } from '@/utils'
const props = defineProps({ url: String, name: String })
const failed = ref('')
const src = computed(() => link(props.url))
const initial = computed(() => Array.from(props.name?.trim() || '?')[0].toUpperCase())
</script>

<template>
  <img
    v-if="src && src !== failed"
    :key="src"
    class="avatar"
    :src="src"
    loading="lazy"
    alt=""
    @error="failed = src"
  />
  <span v-else class="avatar fallback" aria-hidden="true">{{ initial }}</span>
</template>

<style scoped>
.fallback {
  background: var(--tint);
  color: var(--accent);
}
</style>
