---
version: "v6.34.1"
date: 2026-11-30
time: "11:05"
type: fix
description: 修掉首页控制台的 Failed to fetch 红字，浏览量统计改走国内可达的 Waline 反代
---

## 首页控制台那条红字

首页加载后控制台会冒一条 `Uncaught (in promise) TypeError: Failed to fetch`，来自首页的浏览量统计。
它不影响页面本身，但会让人以为站点出了故障——实际是两件事叠在一起。

### 为什么会报错

- 统计请求打到了 `*.vercel.app`，这个域名在国内被 DNS 污染 + TCP 阻断，`fetch` 必然失败。
- `pageviewCount()` 自己返回 Promise，但调用处没 `return` 也没接 `.catch`，失败就成了「没人处理的 Promise 拒绝」，浏览器按未捕获异常报红。

两件事缺一不可：只有网络问题时是一句 warning，只有代码问题时不会失败。

### 改了什么

- `src/layouts/MainGridLayout.astro:295` —— 把 `pageviewCount()` 的 Promise 接回链上（`return` + 就地 `.catch`），评论服务不可达时只打一条 `console.warn`，不再抛未捕获异常。
- 统计地址切到 Cloudflare Worker 反代 `https://waline.jojocode.cn`（`PUBLIC_WALINE_SERVER`），回源由 CF 机房发起，不受国内网络限制。

### 你这边会看到

- 首页控制台干净了，浏览量数字正常显示。
- 文章列表卡片、文章页的浏览量一并恢复；评论与留言板走同一地址，一起可用。
- 网络再抖动，最坏情况只是少一个数字，不会有红字。
