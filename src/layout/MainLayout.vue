<script setup>
import { ref, watch, onScopeDispose } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  LayoutDashboard,
  Files,
  Activity,
  Globe2,
  Map,
  MessagesSquare,
  ScrollText,
  LogOut,
  Moon,
  Sun,
  Menu,
  RefreshCw,
  ArrowUpRight,
  CalendarDays,
  X,
} from '@lucide/vue'
import { username, clearSession } from '@/api/session'
import { site, isoDay } from '@/utils'
import { ui, toggleTheme } from '@/composables/resource'
const router = useRouter(),
  route = useRoute()

const links = [
  ['/', '站点概览', LayoutDashboard],
  ['/pages', '页面分析', Files],
  ['/performance', '性能监控', Activity],
  ['/map/world', '全球分布', Globe2],
  ['/map/china', '中国分布', Map],
  ['/comments', '社区互动', MessagesSquare],
  ['/logs', '访问日志', ScrollText],
]
const open = ref(false),
  spinning = ref(false),
  confirm = ref(null)
const displayName = username()
const today = ref(isoDay())
const rollover = setInterval(() => {
  if (today.value !== isoDay()) {
    today.value = isoDay()
    ui.refresh++
  }
}, 30000)
onScopeDispose(() => clearInterval(rollover))
watch(
  () => route.fullPath,
  () => (open.value = false),
)
function refresh() {
  ui.refresh++
  spinning.value = true
  today.value = isoDay()
  setTimeout(() => (spinning.value = false), 580)
}
function logout() {
  clearSession()
  router.replace('/login')
}
</script>

<template>
  <div class="shell" :class="{ dark: ui.dark, open }" @keydown.esc="open = false">
    <header class="topnav">
      <div class="frame">
        <button
          class="icon mobile"
          @click="open = !open"
          :aria-expanded="open"
          :aria-label="open ? '关闭菜单' : '打开菜单'"
        >
          <component :is="open ? X : Menu" />
        </button>
        <router-link class="brand" to="/">
          <img src="/orbit.svg" alt="" />
          Orbit
        </router-link>
        <a class="site" :href="site.href" target="_blank" rel="noopener" title="打开站点">
          {{ site.host }}
          <ArrowUpRight />
        </a>
        <button v-if="open" class="scrim" aria-label="关闭" @click="open = false" />
        <nav aria-label="工作台">
          <router-link
            v-for="[url, label, icon] in links"
            :key="url"
            :to="url"
            :class="{ active: route.path === url || (url === '/pages' && route.name === 'PageDetail') }"
            @click="open = false"
          >
            <component :is="icon" />
            {{ label }}
          </router-link>
          <a class="mobile-site" :href="site.href" target="_blank" rel="noopener">
            <ArrowUpRight />
            {{ site.host }}
          </a>
        </nav>
        <div class="account row">
          <button class="icon" :title="ui.dark ? '浅色模式' : '深色模式'" @click="toggleTheme">
            <component :is="ui.dark ? Sun : Moon" />
          </button>
          <div class="user-menu row">
            <span class="avatar" :title="displayName">{{ displayName[0].toUpperCase() }}</span>
            <button class="icon" title="退出登录" aria-label="退出登录" @click="confirm.showModal()">
              <LogOut />
            </button>
          </div>
        </div>
      </div>
    </header>
    <main class="frame workspace">
      <div class="headline">
        <h1>{{ route.meta.title }}</h1>
        <div class="row">
          <span class="date" title="北京时间">
            <CalendarDays />
            {{ today.replace('-', ' 年 ').replace('-', ' 月 ') }} 日
          </span>
          <button
            class="btn refresh"
            aria-label="刷新数据"
            title="刷新数据"
            :disabled="spinning"
            @click="refresh"
          >
            <RefreshCw :class="{ spin: spinning }" />
            <span>刷新</span>
          </button>
        </div>
      </div>
      <router-view :key="route.path" />
    </main>
    <dialog ref="confirm">
      <div class="row">
        <LogOut />
        <h2>退出 Orbit？</h2>
      </div>
      <p>当前账号为 {{ displayName }}，下次访问时需要重新登录。</p>
      <div class="row end">
        <button class="btn" @click="confirm.close()">取消</button>
        <button class="primary" @click="logout">退出登录</button>
      </div>
    </dialog>
  </div>
</template>
