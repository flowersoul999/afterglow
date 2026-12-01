---
version: "v6.35.0"
date: 2026-11-30
time: "17:05"
type: feature
description: 站长后台新增「访问统计」看板，直连 Umami 展示访客、页面、地区、设备等聚合数据
---

## 后台加了一块访问统计看板

在 `/admin` 左栏点「访问统计」就能看到一块实时看板，不用再跳到 Umami 控制台。数据全部走现有的 Umami 公开分享接口（和首页「访问轨迹」取 UV/PV 同一套链路），不新建后端、不逐访客埋点。

看板包含：

- **总览六卡**：访客（匿名去重 UV）、访问量（PV）、访问次数、跳出率、平均停留、覆盖地区数，前三项带与上一周期的涨跌对比
- **访问趋势**：按天（今天按小时）的 PV 柱状图，hover 看具体数值
- **热门页面**：访问最多的页面 TOP 10（剥掉站点后缀）
- **地区分布**：省份 / 城市 / 国家三个子维度切换，带国旗，国内省份自动映射成中文名
- **设备 / 浏览器 / 操作系统 / 来源**：各维度排行条

### 实现要点

- 新建 `src/utils/umami-client.ts`：封装 share token 换取（持久缓存 1 小时，和首页共用 `umami_share_data` 这个 localStorage 键，避免重复请求）+ stats / pageviews / metrics 三类读数；`url` 维度被分享权限禁掉（返回 400），页面排行改用 `title`，效果一样
- 新建 `src/components/admin/AdminAnalyticsBoard.svelte`：后台私有面板，参照 `AdminStatusBoard` 的 `privateBoard` 模式，在 `admin-collections.ts` 里注册了一个 `analytics` 集合，左栏选中后右栏渲染看板、不走通用表单
- 接口没配或缺 shareId 时显示「未配置 Umami」引导；请求失败保留已加载数据并给重试按钮，不会整页空白
- 地区、设备、浏览器等英文 / 编码返回值在 client 里统一格式化成中文可读名；国旗用国家代码转 regional indicator emoji
