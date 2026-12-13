---
version: "v6.55.1"
date: 2026-12-13
time: "10:47"
type: improvement
description: 米塔换上像素头像和 40 句小屋对白，轻点逐字落下的台词就能换句
---

## 门铃怎么慢了半拍

- 米塔准备了 40 句新对白。文字逐个落下，遇到标点会停一停，轻点正文随时换句。
- 点右上角的「···」可以播放、暂停、分享或收起对话。收起后点站长头像就能重新打开。
- 开启系统的减少动态效果后，台词会整句显示。
- 相关文件见 `src/config/homeConfig.ts:104`、`src/components/layout/HomeMobile.astro:187`、`src/utils/home-mobile-dialogue.ts:28` 和 `src/styles/components/home-mobile.css:354`。
