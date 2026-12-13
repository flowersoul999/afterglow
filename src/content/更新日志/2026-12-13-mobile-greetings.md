---
version: "v6.58.0"
date: 2026-12-13
time: "12:04"
type: feature
description: 每次进入手机首页，随机读到一组两行短句
---

## 今天会遇见哪一句

- 昵称下方有 54 组短句，包含海边来信、程序员笑话、游戏奇遇、日常小事和暖心鼓励。
- 刷新或从别的页面回到首页，会换一组。同一标签页内一轮读完再重复。切换风景和主题时保留当前两行。
- 相关文件：文案在 `src/config/homeConfig.ts` 的 `mobileGreetings`，轮播逻辑在 `src/components/layout/HomeMobile.astro` 的 `initGreeting()`。
