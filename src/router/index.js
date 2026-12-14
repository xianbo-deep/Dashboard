import { createRouter, createWebHashHistory } from 'vue-router'
import { token } from '@/api/session'
const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    {
      path: '/login',
      name: 'login',
      component: () => import('@/views/Login.vue'),
      meta: { title: '登录' },
    },
    {
      path: '/',
      component: () => import('@/layout/MainLayout.vue'),
      children: [
        {
          path: '',
          name: 'dashboard',
          component: () => import('@/views/Dashboard.vue'),
          meta: { title: '站点概览' },
        },
        {
          path: 'pages',
          name: 'pages',
          component: () => import('@/views/Pages.vue'),
          meta: { title: '页面分析' },
        },
        {
          path: 'pages/detail',
          name: 'PageDetail',
          component: () => import('@/views/PageDetail.vue'),
          meta: { title: '页面详情' },
        },
        {
          path: 'performance',
          name: 'performance',
          component: () => import('@/views/Performance.vue'),
          meta: { title: '性能监控' },
        },
        ...['world', 'china'].map((area) => ({
          path: 'map/' + area,
          name: area + '-map',
          component: () => import('@/views/VisitorMap.vue'),
          meta: { title: area === 'world' ? '全球分布' : '中国分布' },
        })),
        {
          path: 'comments',
          name: 'comments',
          component: () => import('@/views/Comments.vue'),
          meta: { title: '社区互动' },
        },
        {
          path: 'logs',
          name: 'logs',
          component: () => import('@/views/AccessLogs.vue'),
          meta: { title: '访问日志' },
        },
      ],
    },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
  scrollBehavior(to, from, saved) {
    return saved || (to.path !== from.path ? { top: 0 } : false)
  },
})
router.beforeEach((to) => {
  if (to.name !== 'login' && !token())
    return { name: 'login', query: to.path === '/' ? {} : { next: to.fullPath } }
  if (to.name === 'login' && token()) return '/'
})
router.afterEach((to) => {
  document.title = to.meta.title + ' · Orbit'
})
export default router
