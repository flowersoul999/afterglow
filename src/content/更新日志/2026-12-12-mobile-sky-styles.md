---
version: "v6.55.0"
date: 2026-12-12
time: "22:00"
type: feature
description: 手机首页可以在海雾渐隐、头像星轨和像素云边之间切换
---

## 给头像换一片天空

- 点手机首页右上角的风景图标，选择「海雾渐隐」「头像星轨」或「像素云边」。
- 默认的海雾会把海岸慢慢融入页面。星轨把太阳或月亮放到头像旁边，云边则沿着海岸画出几层像素云。
- 浏览器会记住上次选的风景。早上六点和傍晚六点切换昼夜时，风景样式保持不变。
- 相关文件见 `src/components/layout/HomePixelSky.astro:6`、`src/components/layout/HomeMobile.astro:420` 和 `src/styles/components/home-mobile.css:65`。
