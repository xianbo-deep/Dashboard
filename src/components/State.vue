<script setup>
import { LoaderCircle, CloudOff, Inbox, RotateCw } from '@lucide/vue'
defineProps({ source: Object, empty: Boolean, message: { type: String, default: '暂无数据' } })
</script>
<template>
  <div v-if="source?.error" class="state" role="alert">
    <CloudOff />
    数据加载失败
    <button class="link" @click="source.load()">
      <RotateCw />
      重新加载
    </button>
  </div>
  <div v-else-if="source?.loading && !source.data" class="state" role="status">
    <LoaderCircle class="spin" />
    正在加载
  </div>
  <div v-else-if="empty" class="state">
    <Inbox />
    {{ message }}
  </div>
  <slot v-else />
</template>
