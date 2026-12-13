---
version: "v6.56.0"
date: 2026-12-13
time: "11:32"
type: feature
description: 手机底栏右侧的小唱片可以直接播放和暂停站内音乐
---

## 随手放首歌

- 点小唱片播放，再点暂停。与站内播放器共用歌单和进度，切换文章时继续播放。
- 歌单加载时再点一次可以取消。获取歌单失败后，点唱片可重试。
- 开启系统的减少动态效果时，播放与暂停图标仍会切换，唱片保持静止。
- 相关文件见 `src/components/layout/MobileDock.astro:47`、`src/components/features/MusicManager.astro:347` 和 `src/styles/components/mobile-dock.css:129`。
