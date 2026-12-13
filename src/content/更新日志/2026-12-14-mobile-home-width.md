---
version: "v6.58.4"
date: 2026-12-14
time: "01:13"
type: fix
description: 手机首页整体居中，首屏和文章区统一限制在 365 像素内
---

## 手机首页宽度

- 首屏风景和下方文章区共用 365 像素的宽度上限，更窄的屏幕按实际可用宽度显示。
- 相关样式见 `src/styles/components/home-mobile.css` 的 `.home-mobile`。
