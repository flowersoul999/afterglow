---
version: "v6.58.1"
date: 2026-12-13
time: "14:10"
type: fix
description: 手机首屏天空不再顶出一条空白，页面也不再被撑宽
---

## 天空贴上屏幕顶端

- 首屏内容容器的顶部外边距改为 0，像素天空从屏幕顶端开始铺，状态栏下方不再露出一条白。
- 天空宽度补回两侧内边距后，加了等量的负外边距，右侧不再溢出半个间距，页面恢复不能左右拖动。
- 相关文件：`src/styles/components/home-mobile.css` 的 `.home-sky` 与 `.home-mobile-hero__main`。
