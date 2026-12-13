---
version: "v6.58.5"
date: 2026-12-14
time: "01:21"
type: fix
description: 手机首页风景铺到两侧，米塔对话框和小剧场减少左右留白
---

## 手机首页两侧留白

- 移除首页外层的固定宽度上限，顶部风景随窗口铺满。
- 对话框和「站长的一天」在常见手机屏幕上每侧留约 5%，较宽窗口下内容最多 390 像素并保持居中。
- 相关样式见 `src/styles/components/home-mobile.css` 的 `.home-mobile-hero`。
