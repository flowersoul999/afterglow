---
version: "v6.63.2"
date: 2026-12-17
time: "22:05"
type: fix
description: 首页恢复原版，小屋切换入口暂时移至站长后台。
---

打开首页时直接显示原版内容，之前选过小屋的访客也一样。桌面端站长登录后台后可从侧栏打开小屋预览，退出后回到后台。

涉及 HomeHero.astro、Homecoming.astro、admin.astro、AdminApp.svelte 和 homecoming.ts。