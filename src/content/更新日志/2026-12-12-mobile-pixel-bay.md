---
version: "v6.54.1"
date: 2026-12-12
time: "21:47"
type: improvement
description: 手机首页顶部换成昼夜海湾，米塔用新的像素对话框打招呼
---

## 头像背后多了一座灯塔

- 头像和海湾接在一起，白天能看见海面和帆船，夜里灯塔和港口会亮灯。风景和手机菜单一起随当地时间变化。
- 米塔的名字旁边多了一枚像素表情。点正文或「下一句」都能继续对话，播放、分享和收起放在右上方。
- 保留 40 句台词和点头像重新展开的操作，长句换行时给下面的「站长的一天」留出空间。
- 没有置顶文章时，向下滑就能看到「最新更新」，不再显示空的置顶区。
- 相关文件见 `src/components/layout/HomeMobile.astro:100`、`src/components/layout/HomePixelSky.astro:1` 和 `src/styles/components/home-mobile.css:28`。
