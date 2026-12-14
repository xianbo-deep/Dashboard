# Orbit

基于 Vue 3、Vue Router、Axios 和 ECharts 的站点分析后台。使用 Hash 路由，保留原有的页面地址。生产页面只使用后端数据。

工作台默认使用深色主题。点击顶部的日月图标切换主题，浏览器会记住选择。首页流量趋势可切换折线图和柱状图，访客来源的点阵图显示地区的大致位置，未匹配到坐标的记录仍计入下方排行。点阵图及地区中心坐标由随附的 ECharts 世界地图生成，标记不代表访客的精确位置。

## 本地运行

使用 Node.js 22.12 或更高版本。首次运行先执行 `npm ci`，然后执行 `npm run dev`。运行 `npm run build` 生成 `dist/`，再用 `npm run preview` 预览构建结果。

环境变量由 Vite 在构建时读取，可以在项目根目录的 `.env.local` 中覆盖。两项均为公开地址，不要填入凭据。

| 变量 | 默认值 | 用途 |
| --- | --- | --- |
| `VITE_API_BASE_URL` | `https://api.xbzhong.cn` | HTTP 及 WebSocket 的服务地址，不含 `/admin` |
| `VITE_SITE_URL` | `https://xbzhong.cn` | 站点入口和相对路径链接的基准地址 |

## 回归测试

`npm test` 先构建项目，然后用 Playwright 在本地预览服务器上运行浏览器测试。测试拦截管理接口和 WebSocket，使用 `tests/orbit.spec.js` 的测试数据，不需要真实账号。Windows 默认调用已安装的 Chrome。其他系统可先运行 `npx playwright install chromium`，或设置环境变量 `ORBIT_BROWSER` 为已安装的浏览器通道，例如 `msedge`。

## 接口与统计口径

- 首页的实时推送包含今日 PV、UV 和近三分钟在线人数。日志总数、地区、热门页面等使用 HTTP 数据，可通过顶部刷新。涨跌幅与昨天全天比较。服务返回的小数比值按百分比展示。
- 概览地区图计算前五个地区内部的占比。响应列表包含状态码不等于 200 的记录，也会包含重定向。
- 页面分析通过 `pageSize` 分页，搜索使用 `/admin/analysis/querypath`。访问日志通过 `page_size` 分页。后端限定每页最多 100 条，排序及 CSV 导出仅作用于当前页。
- 展开页面行时使用路径包含匹配。详情页使用精确路径，趋势统计近 24 小时，指标、地区及设备统计全部历史。
- 访客地图按访问次数排名，起止日期使用北京时间的整天范围，传递毫秒时间戳。地图数据沿用 Apache ECharts 4.9.0 的 `map/json`，本地资源及许可在 `public/maps/`，图表运行时使用 ECharts 6。
- 社区统计用 `days=0` 表示全部。最新动态由服务端限定在近三个月内。
