---
version: "v6.56.1"
date: 2026-12-13
time: "11:38"
type: improvement
description: 手机底栏精简为首页、菜单和音乐，搜索与主题移到小屋窗景下方
---

## 三个入口，一条底栏

- 点「首页」回首页，在首页再点一次就能回到页首。底栏移除了返回键。
- 点「菜单」，窗景下方可以搜索、逛网站导航、切换主题或更换背景。
- 点「音乐」播放，播放时音符会换成声波，点「暂停」即可暂停。
- 相关文件见 `src/components/layout/MobileDock.astro:7`、`src/components/layout/MobileMenuSheet.astro:71` 和 `src/styles/components/mobile-dock.css:7`。
