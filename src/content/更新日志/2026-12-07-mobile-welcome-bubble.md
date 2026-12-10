---
version: "v6.37.6"
date: 2026-12-07
time: "00:42"
type: improvement
description: 手机欢迎提示改为对话框上方的轻量圆角气泡
---

## 欢迎提示轻一点

- 手机首页的底部欢迎横幅改为对话框上方的小圆角气泡，统计与导航不再被遮住。
- 保留一句时段问候，使用对话框同款奶白柔粉配色，短暂停留后自动淡出。
- 桌面继续使用原有欢迎提示；同一次会话只展示一次。
- 关键文件：`src/components/features/HomeWelcomeToast.astro`、`src/components/layout/HomeMobile.astro`。
