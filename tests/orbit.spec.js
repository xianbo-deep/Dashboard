import { test, expect } from '@playwright/test'

// Keep HTTP and WebSocket fixtures entirely outside the production app.
async function fixture(page, overrides = {}) {
  const requests = [],
    errors = [],
    sockets = []
  page.on('pageerror', (error) => errors.push(error.message))
  const paths = [{ path: '/posts/vue/', pv: 24, uv: 8, avgLatency: 42 }]
  const values = {
    login: { token: 'orbit-test' },
    'dashboard/summary': {
      pv: 24,
      uv: 8,
      online_count: 2,
      total_log_count: 801,
      pv_percent: 0.2,
      uv_percent: -0.125,
    },
    'dashboard/trend': [
      { date: '2026-01-01', pv: 22, uv: 9 },
      { date: '2026-01-02', pv: 24, uv: 8 },
    ],
    'dashboard/insights': {
      geo_stat_items: [{ country: '中国', count: 38 }],
      error_logs: [{ path: '/missing', status: 404, time: '2026-01-03T01:34:00Z' }],
    },
    'analysis/metrics': { totalPV: 24, totalUV: 8, avgLatency: 42, hotPage: '/posts/vue/' },
    'analysis/source': { countries: [{ country: '中国', percent: 87 }], devices: null },
    'analysis/pathDetail/metric': { pv: 24, uv: 8 },
    'discussionmap/metric': { total_comments: 8, total_replies: 3, total_reactions: 11 },
    'visitormap/map': [{ country: 'China', visitors: 24 }],
    'visitormap/chineseMap': [{ province: '江苏省', visitors: 13 }],
  }
  await page.routeWebSocket('**/admin/ws*', (socket) => sockets.push(socket))
  await page.route('**/*', async (route) => {
    const url = new URL(route.request().url())
    const key = url.pathname.split('/admin/')[1]
    if (!key) return url.origin === 'http://127.0.0.1:4187' ? route.continue() : route.abort()
    const params = Object.fromEntries(url.searchParams)
    requests.push({ key, params })
    if (overrides[key]) return overrides[key](route, params)
    if (['analysis/path', 'analysis/querypath', 'accesslog/logs'].includes(key)) {
      const logs = key === 'accesslog/logs'
      const list = logs
        ? [
            {
              path: '/posts/vue/',
              visitor_id: 'demo',
              ip: '192.0.2.1',
              visit_time: '2026-01-05 18:00:00',
              status: 404,
              latency: 328,
            },
          ]
        : paths
      return route.fulfill({
        json: {
          code: 0,
          data: {
            page: +params.page,
            page_size: +(logs ? params.page_size : params.pageSize),
            total: 121,
            list,
          },
        },
      })
    }
    return route.fulfill({ json: { code: 0, data: values[key] ?? null } })
  })
  await page.goto('/')
  await page.getByLabel('账号').fill('Demo')
  await page.locator('#password').fill('fixture')
  await page.locator('#password').press('Enter')
  await expect(page.getByText('实时连接')).toBeVisible()
  return { requests, errors, sockets }
}
test('首页仅同步一次，实时事件更新在线数据，主题可切换', async ({ page }) => {
  const { requests, sockets, errors } = await fixture(page)
  await expect(page.getByText('20.0%', { exact: true })).toBeVisible()
  await expect(page.getByText('12.5%', { exact: true })).toBeVisible()
  expect(requests.filter((r) => r.key === 'dashboard/summary')).toHaveLength(1)
  sockets[0].send(JSON.stringify({ type: 'dashboard_stats', pv: 3769, uv: 26, online_count: 18 }))
  await expect(page.getByText('3,769')).toBeVisible()
  await page.getByTitle('柱状图').click()
  await expect(page.getByTitle('柱状图')).toHaveAttribute('aria-pressed', 'true')
  await page.getByTitle('折线图').click()
  await expect(page.getByTitle('折线图')).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('.shell')).not.toHaveClass(/dark/)
  await page.getByTitle('深色模式').click()
  await expect(page.locator('.shell')).toHaveClass(/dark/)
  await page.reload()
  await expect(page.locator('.shell')).toHaveClass(/dark/)
  await page.getByTitle('浅色模式').click()
  await expect(page.locator('.shell')).not.toHaveClass(/dark/)
  expect(errors).toEqual([])
})
test('桌面侧栏可以收起并记忆选择，切换图例不会重新请求数据', async ({ page }) => {
  const { requests, errors } = await fixture(page)
  const legend = page.getByRole('button', { name: /日均浏览量/ })
  await expect(legend).toContainText('23')
  await expect(page.getByRole('button', { name: /日均访客数/ })).toContainText('9')
  await legend.click()
  await expect(legend).toHaveAttribute('aria-pressed', 'false')
  await expect(page.getByRole('img', { name: '访客数 UV折线图' })).toBeVisible()
  await legend.click()
  await expect(legend).toHaveAttribute('aria-pressed', 'true')
  expect(requests.filter((r) => r.key === 'dashboard/trend')).toHaveLength(1)
  await page.getByTitle('收起侧栏').click()
  await page.reload()
  await expect(page.getByTitle('展开侧栏')).toBeVisible()
  await page.getByRole('link', { name: '性能监控' }).click()
  await expect(page.locator('h1')).toHaveText('性能监控')
  await page.getByTitle('展开侧栏').click()
  await expect(page.locator('nav').getByText('站点概览')).toBeVisible()
  expect(errors).toEqual([])
})
test('移动菜单支持键盘关闭，地图快捷区间与自定义查询相互切换', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 })
  const { requests, errors } = await fixture(page)
  const menu = page.getByLabel('打开菜单')
  await menu.click()
  await expect(page.getByLabel('关闭菜单')).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(menu).toBeFocused()
  await menu.click()
  await page.getByRole('link', { name: '全球分布' }).click()
  const month = page.getByRole('button', { name: '30 天' })
  await month.click()
  await expect(month).toHaveAttribute('aria-pressed', 'true')
  const duration = () => {
    const range = requests.findLast((r) => r.key === 'visitormap/map')?.params
    return Number(range?.endTime) - Number(range?.startTime) + 1
  }
  await expect.poll(duration).toBe(30 * 86400000)
  await page.getByLabel('开始日期').fill('2025-06-07')
  await page.getByLabel('结束日期').fill('2025-06-08')
  await page.getByRole('button', { name: '查询' }).click()
  await expect.poll(duration).toBe(2 * 86400000)
  await expect(month).toHaveAttribute('aria-pressed', 'false')
  expect(errors).toEqual([])
})
test('延迟到达的概览只补全日志总数，不覆盖期间收到的实时数据', async ({ page }) => {
  let release
  const gate = new Promise((resolve) => {
    release = resolve
  })
  const { sockets } = await fixture(page, {
    'dashboard/summary': async (route) => {
      await gate
      await route.fulfill({
        json: { code: 0, data: { pv: 1, uv: 1, online_count: 1, total_log_count: 980 } },
      })
    },
  })
  sockets[0].send(JSON.stringify({ type: 'dashboard_stats', pv: 512, uv: 128, online_count: 32 }))
  await expect(page.getByText('512', { exact: true })).toBeVisible()
  release()
  await expect(page.getByText('980', { exact: true })).toBeVisible()
  await expect(page.getByText('512', { exact: true })).toBeVisible()
})
test('空日志与故障分别显示，退出登录后不再显示数据', async ({ page }) => {
  await fixture(page, {
    'dashboard/insights': (route) =>
      route.fulfill({ json: { code: 0, data: { geo_stat_items: null, error_logs: null } } }),
  })
  await expect(page.getByText('暂无非 200 响应')).toBeVisible()
  await page.getByTitle('退出登录').click()
  await page.getByRole('dialog').getByText('退出登录').click()
  await expect(page.getByLabel('账号')).toBeVisible()
  await page.goto('/#/pages')
  await expect(page).toHaveURL(/#\/login/)
})
test('独立处理趋势和地区请求失败，支持重试', async ({ page }) => {
  const fail = (route) => route.fulfill({ status: 500, json: { code: 1005 } })
  const overrides = { 'dashboard/trend': fail, 'dashboard/insights': fail }
  await fixture(page, overrides)
  await expect(page.getByText('重新加载')).toHaveCount(3)
  await expect(page.getByText('暂无非 200 响应')).toHaveCount(0)
  await expect(page.getByText('801', { exact: true })).toBeVisible()
  delete overrides['dashboard/insights']
  await page.getByText('重新加载').last().click()
  await expect(page.getByText('/missing')).toBeVisible()
  await expect(page.getByText('重新加载')).toHaveCount(1)
})
test('按接口区分分页参数，路径搜索、展开、详情返回与日志筛选', async ({ page }) => {
  const { requests, errors } = await fixture(page)
  await page.getByText('页面分析', { exact: true }).click()
  await page.getByTitle('下一页').click()
  await expect
    .poll(() =>
      requests.some(
        (r) => r.key === 'analysis/path' && r.params.page === '2' && r.params.pageSize === '10',
      ),
    )
    .toBe(true)
  await page.getByLabel('搜索路径').fill('vue')
  await expect
    .poll(() =>
      requests.some(
        (r) => r.key === 'analysis/querypath' && r.params.path === 'vue' && r.params.page === '1',
      ),
    )
    .toBe(true)
  await page.getByTitle('相似路径来源').click()
  await expect(page.getByText('87%')).toBeVisible()
  const download = page.waitForEvent('download')
  await page.getByText('导出本页').click()
  expect((await download).suggestedFilename()).toBe('Orbit-pages-1.csv')
  await page.getByText('详情', { exact: true }).click()
  await page.getByText('返回', { exact: true }).click()
  await expect(page.getByLabel('搜索路径')).toHaveValue('vue')
  await page.locator('nav').getByText('访问日志').click()
  await page.getByLabel('状态码').selectOption('404')
  await expect
    .poll(() =>
      requests.some(
        (r) =>
          r.key === 'accesslog/logs' && r.params.status === '404' && r.params.page_size === '10',
      ),
    )
    .toBe(true)
  await page.locator('tbody tr').first().click()
  await expect(page.getByText('访问详情')).toBeVisible()
  expect(errors).toEqual([])
})
test('登录失效后走 Hash 路由并保留页面', async ({ page }) => {
  const overrides = {}
  await fixture(page, overrides)
  overrides['accesslog/logs'] = (route) => route.fulfill({ status: 401, json: { code: 2001 } })
  await page.locator('nav').getByText('访问日志').click()
  await expect(page.getByText(/登录已过期/)).toBeVisible()
  await expect(page).toHaveURL(/#\/login\?/)
  delete overrides['accesslog/logs']
  await page.getByLabel('账号').fill('Demo')
  await page.locator('#password').fill('fixture')
  await page.locator('#password').press('Enter')
  await expect(page).toHaveURL(/#\/logs$/)
})
test('窄屏视图、地图日期和互动全量参数', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const { requests, errors } = await fixture(page)
  for (const name of ['页面分析', '性能监控', '全球分布', '中国分布', '社区互动', '访问日志']) {
    await page.getByLabel('打开菜单').click()
    await page.locator('nav').getByText(name).click()
    await expect(page.locator('h1')).toHaveText(name)
    await expect(page.getByText('正在加载')).toHaveCount(0)
    if (name.includes('分布')) await expect(page.locator('canvas')).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
  }
  const range = requests.find((r) => r.key === 'visitormap/map').params
  expect(+range.endTime - +range.startTime).toBe(7 * 86400000 - 1)
  expect(requests.some((r) => r.key === 'discussionmap/metric' && r.params.days === '0')).toBe(true)
  expect(errors).toEqual([])
})

test('地区排行只有一项时，地图在平板和桌面仍有完整的绘图区', async ({ page }) => {
  await fixture(page)
  await page.goto('/#/map/china')
  await expect(page.getByText('江苏', { exact: true })).toBeVisible()
  for (const width of [1366, 900, 768, 320]) {
    await page.setViewportSize({ width, height: 850 })
    const canvas = page.locator('.map canvas').first()
    await expect
      .poll(() =>
        canvas.evaluate(
          (el) =>
            el.clientHeight >= 260 && Math.abs(el.clientWidth - el.closest('.map').clientWidth) < 2,
        ),
      )
      .toBe(true)
  }
})

test('窄屏容纳长路径、大数字与翻页操作', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 760 })
  const path = '/posts/' + 'weekly-report-'.repeat(12)
  const data = {
    list: [{ path, pv: 127800, uv: 1800, avgLatency: 134 }],
    total: 22849579,
    page_size: 10,
  }
  const { errors } = await fixture(page, {
    'analysis/path': (route, params) =>
      route.fulfill({ json: { code: 0, data: { ...data, page: +params.page } } }),
    'analysis/metrics': (route) =>
      route.fulfill({
        json: {
          code: 0,
          data: {
            totalPV: 12800000,
            totalUV: 618987,
            avgLatency: 1024,
            hotPage: path,
          },
        },
      }),
  })
  await page.goto('/#/pages')
  await expect(page.getByText('12,800,000')).toBeVisible()
  await expect(page.getByText('共 22,849,579 条')).toBeVisible()
  const clipped = await page
    .locator('.metric strong, .pager span, .pager, .navigation')
    .evaluateAll((els) =>
      els.some((el) => !el.closest('.hot') && el.scrollWidth > el.clientWidth + 1),
    )
  expect(clipped).toBe(false)
  await page.getByTitle('下一页').click()
  await expect(page.getByLabel('页码')).toHaveValue('2')
  await page.getByText('详情', { exact: true }).click()
  const external = page.locator('a.link[target="_blank"]').filter({ hasText: path })
  await expect(external.locator('svg')).toBeInViewport()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  expect(errors).toEqual([])
})

test('社区头像地址缺失或无法加载时显示姓名首字', async ({ page }) => {
  const people = [
    { name: '李明', avatar: null, totalFeeds: 8 },
    { name: 'Sam', avatar: 'https://example.invalid/avatar', totalFeeds: 2 },
  ]
  await fixture(page, {
    'discussionmap/activeuser': (route) => route.fulfill({ json: { code: 0, data: people } }),
  })
  await page.goto('/#/comments')
  await expect(page.locator('.people .avatar')).toHaveText(['李', 'S'])
})
