<script setup>
import { ref, watch, onScopeDispose, nextTick } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  LayoutGrid,
  Files,
  Activity,
  Earth,
  MapPinned,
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
  PanelLeftClose,
  PanelLeftOpen,
  Globe,
} from '@lucide/vue'
import { username, clearSession } from '@/api/session'
import { site, isoDay } from '@/utils'
import { ui, toggleTheme } from '@/composables/resource'

const router = useRouter()
const route = useRoute()
const groups = [
  {
    title: '数据分析',
    items: [
      ['/', '站点概览', LayoutGrid],
      ['/pages', '页面分析', Files],
      ['/performance', '性能监控', Activity],
    ],
  },
  {
    title: '访客分布',
    items: [
      ['/map/world', '全球分布', Earth],
      ['/map/china', '中国分布', MapPinned],
    ],
  },
  {
    title: '站点管理',
    items: [
      ['/comments', '社区互动', MessagesSquare],
      ['/logs', '访问日志', ScrollText],
    ],
  },
]
const open = ref(false)
const collapsed = ref(localStorage.getItem('orbit.compact') === 'true')
const spinning = ref(false)
const confirm = ref(null)
const trigger = ref(null)
const close = ref(null)
const displayName = username()
const today = ref(isoDay())
const rollover = setInterval(() => {
  if (today.value !== isoDay()) {
    today.value = isoDay()
    ui.refresh++
  }
}, 30000)
const mobile = window.matchMedia('(max-width: 800px)')
function closeMenu() {
  open.value = false
}
mobile.addEventListener('change', closeMenu)
onScopeDispose(() => {
  clearInterval(rollover)
  mobile.removeEventListener('change', closeMenu)
})
watch(() => route.fullPath, closeMenu)
watch(open, async (value) => {
  await nextTick()
  if (mobile.matches) (value ? close : trigger).value?.focus()
})
function collapse() {
  collapsed.value = !collapsed.value
  localStorage.setItem('orbit.compact', String(collapsed.value))
}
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
  <div
    class="shell"
    :class="{ dark: ui.dark, open, collapsed }"
    @keydown.esc="!confirm?.open && closeMenu()"
  >
    <button v-if="open" class="scrim" aria-label="关闭" @click="closeMenu" tabindex="-1" />
    <aside class="sidebar" aria-label="侧边栏">
      <div class="row spread brand-line">
        <router-link class="brand" to="/" aria-label="Orbit" @click="closeMenu">
          <img src="/orbit.svg" alt="" />
          <span class="full">Orbit</span>
        </router-link>
        <button
          class="icon collapse"
          :title="collapsed ? '展开侧栏' : '收起侧栏'"
          @click="collapse"
        >
          <component :is="collapsed ? PanelLeftOpen : PanelLeftClose" />
        </button>
        <button ref="close" class="icon mobile" aria-label="关闭菜单" @click="closeMenu">
          <X />
        </button>
      </div>
      <a
        class="site row"
        :href="site.href"
        target="_blank"
        rel="noopener"
        :title="'打开 ' + site.host"
      >
        <Globe />
        <span class="truncate grow full">{{ site.host }}</span>
        <ArrowUpRight class="full" />
      </a>
      <nav aria-label="工作台">
        <div v-for="group in groups" :key="group.title" class="group">
          <div class="full group-title">{{ group.title }}</div>
          <router-link
            v-for="[url, label, icon] in group.items"
            :key="url"
            :to="url"
            :title="label"
            :aria-label="label"
            :class="{
              active: route.path === url || (url === '/pages' && route.name === 'PageDetail'),
            }"
            @click="closeMenu"
          >
            <component :is="icon" />
            <span class="full">{{ label }}</span>
          </router-link>
        </div>
      </nav>
      <div class="tide full" aria-hidden="true">
        <svg viewBox="0 0 224 150" preserveAspectRatio="none" fill="none">
          <path
            v-for="n in 31"
            :key="n"
            stroke="currentColor"
            stroke-width=".75"
            :d="`M-10 ${40 + n * 2.8} C72 ${11 + n * 3}, 130 ${160 - n * 3.6}, 245 ${24 + n * 0.93}`"
          />
        </svg>
      </div>
      <div class="row profile">
        <span class="avatar" :title="displayName">{{ displayName[0].toUpperCase() }}</span>
        <div class="grow full">
          <strong class="truncate">{{ displayName }}</strong>
          <small>管理员</small>
        </div>
        <button class="icon" title="退出登录" aria-label="退出登录" @click="confirm.showModal()">
          <LogOut />
        </button>
      </div>
    </aside>
    <div class="workspace" :inert="open">
      <header class="compact-bar mobile">
        <button
          ref="trigger"
          class="icon"
          @click="open = true"
          :aria-expanded="open"
          aria-label="打开菜单"
        >
          <Menu />
        </button>
        <router-link class="brand" to="/"> <img src="/orbit.svg" alt="" /> Orbit </router-link>
        <a class="link" :href="site.href" target="_blank" rel="noopener">
          <span class="truncate">{{ site.host }}</span>
          <ArrowUpRight />
        </a>
      </header>
      <main class="frame">
        <div class="headline row spread">
          <h1>{{ route.meta.title }}</h1>
          <div class="tools row">
            <time class="date" :datetime="today" title="北京时间">
              <CalendarDays />
              {{ today.replace('-', ' 年 ').replace('-', ' 月 ') }} 日
            </time>
            <button
              class="btn switch"
              :title="ui.dark ? '浅色模式' : '深色模式'"
              @click="toggleTheme"
            >
              <component :is="ui.dark ? Sun : Moon" />
            </button>
            <button
              class="primary refresh"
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
    </div>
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

<style scoped>
.shell {
  --rail: clamp(216px, 16vw, 244px);
  background: linear-gradient(
    to right,
    var(--card) calc(var(--rail) - 1px),
    var(--line) calc(var(--rail) - 1px) var(--rail),
    var(--bg) var(--rail)
  );
  color: var(--text);
  min-height: 100dvh;
}
.sidebar {
  background: var(--card);
  border-right: 1px solid var(--line);
  width: var(--rail);
  position: fixed;
  inset: 0 auto 0 0;
  display: flex;
  flex-direction: column;
  padding: 0 16px;
  z-index: 5;
  overflow: auto;
  overscroll-behavior: contain;
}
.sidebar > * {
  flex-shrink: 0;
}
.brand-line {
  padding: 27px 0 24px 8px;
}
.brand-line .icon {
  color: var(--muted);
}
.site {
  padding: 0 12px;
  gap: 10px;
  height: 42px;
  border: 1px solid var(--line);
  border-radius: 11px;
  box-shadow: var(--shadow);
  font-size: 13px;
  font-weight: 540;
}
.site svg {
  color: var(--accent);
}
.site svg:last-child {
  color: var(--muted);
  width: 15px;
}
.site:hover {
  border-color: var(--accent);
}
nav {
  padding-block: 29px;
}
.group + .group {
  margin-top: 26px;
}
.group-title {
  font-size: 12px;
  color: var(--muted);
  margin: 0 0 9px 14px;
  letter-spacing: 0.05em;
}
nav a {
  display: flex;
  gap: 13px;
  padding: 0 14px;
  height: 44px;
  align-items: center;
  margin-top: 4px;
  border-radius: 11px;
  font-weight: 500;
  color: var(--sub);
}
nav a svg,
.brand-line svg {
  width: 19px;
  height: 19px;
}
nav a:not(.active):hover {
  color: var(--text);
  background: var(--wash);
}
nav a.active {
  color: var(--accent);
  font-weight: 650;
  background: var(--tint);
}
.active svg {
  stroke-width: 2;
}
.active .lucide-layout-grid {
  fill: currentColor;
}
.tide {
  flex: 1 1 auto;
  position: relative;
  margin-inline: -16px;
  overflow: hidden;
  color: var(--brand);
  opacity: 0.23;
}
.tide svg {
  position: absolute;
  bottom: 0;
  width: 100%;
  height: min(100%, 165px);
  mask-image: linear-gradient(0deg, transparent 7%, black 65%, transparent);
}
.profile {
  margin-top: auto;
  border-top: 1px solid var(--grid);
  padding: 21px 3px;
  gap: 11px;
}
.profile .avatar {
  width: 38px;
  height: 38px;
  border-radius: 13px;
  color: var(--accent);
  background: var(--tint);
  font-size: 17px;
}
.profile strong {
  display: block;
}
.profile .icon:hover {
  color: var(--red);
}
.workspace {
  margin-left: var(--rail);
}
.frame {
  width: min(100% - clamp(44px, 5.4vw, 100px), 1480px);
  margin-inline: auto;
  padding: 0 0 40px;
}
.headline {
  padding: 27px 0 24px;
}
.date {
  font-size: 13px;
  color: var(--sub);
  margin-right: 10px;
}
.date svg {
  color: var(--muted);
}
.switch {
  padding: 0;
  width: 36px;
}
.switch svg {
  width: 17px;
  height: 17px;
}
.mobile {
  display: none;
}
@media (min-width: 801px) {
  .shell.collapsed {
    --rail: 76px;
  }
  .collapsed .full {
    display: none;
  }
  .collapsed .brand-line,
  .collapsed .profile {
    flex-direction: column;
    padding-inline: 0;
  }
  .collapsed .site,
  .collapsed nav a {
    padding: 0;
    justify-content: center;
  }
  .collapsed .group + .group {
    border-top: 1px solid var(--line);
    margin-top: 14px;
    padding-top: 10px;
  }
}
@media (min-width: 801px) and (max-width: 1100px) {
  .shell {
    --rail: 76px;
  }
  .full,
  .collapse {
    display: none;
  }
  .brand-line,
  .profile {
    flex-direction: column;
    padding-inline: 0;
  }
  .site,
  nav a {
    padding: 0;
    justify-content: center;
  }
  .sidebar nav {
    margin-inline: -9px;
  }
  .sidebar nav a {
    height: 53px;
    flex-direction: column;
    gap: 4px;
    font-size: 11px;
  }
  .sidebar nav a .full {
    display: block;
  }
  .group + .group {
    border-top: 1px solid var(--line);
    margin-top: 14px;
    padding-top: 10px;
  }
}
@media (max-height: 820px) {
  .brand-line {
    padding-block: 20px;
  }
  .headline {
    padding: 21px 0 19px;
  }
  nav {
    padding-block: 21px;
  }
  .group + .group {
    margin-top: 17px;
  }
  nav a {
    height: 40px;
  }
  .profile {
    padding-block: 15px;
  }
}
@media (max-width: 800px) {
  .shell {
    background: var(--bg);
  }
  .mobile {
    display: flex;
  }
  .sidebar,
  .collapse {
    display: none;
  }
  :global(body:has(.shell.open)) {
    overflow: hidden;
  }
  .open .sidebar {
    display: flex;
    width: min(290px, 85vw);
  }
  .scrim {
    position: fixed;
    inset: 0;
    z-index: 4;
  }
  .workspace {
    margin-left: 0;
  }
  .frame {
    width: calc(100% - 32px);
  }
  .compact-bar {
    height: 60px;
    align-items: center;
    padding-inline: 9px 16px;
    gap: 10px;
    background: var(--card);
    border-bottom: 1px solid var(--line);
  }
  .compact-bar .brand {
    font-size: 21px;
    gap: 6px;
  }
  .compact-bar .brand img {
    width: 29px;
  }
  .compact-bar .link {
    margin-left: auto;
    max-width: 42%;
  }
  .headline {
    padding-block: 18px 15px;
  }
  .switch,
  .refresh {
    width: 34px;
    min-height: 34px;
    padding: 0;
  }
  .date {
    font-size: 12px;
    margin-right: 3px;
  }
  .refresh span,
  .date svg {
    display: none;
  }
}
@media (max-width: 374px) {
  .date {
    display: none;
  }
}
</style>
