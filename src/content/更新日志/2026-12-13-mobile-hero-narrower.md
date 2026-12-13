---
version: "v6.58.2"
date: 2026-12-13
time: "15:25"
type: improvement
description: 手机首屏内容列两侧留白加宽，看起来不再那么满
---

## 收窄一点

- 首屏内容列左右留白从 `clamp(1rem, 4.5vw, 1.5rem)` 调到 `clamp(1.75rem, 7.5vw, 2.5rem)`，手机上约 29px，内容区从 355px 收到 331px。
- 大屏下的内容上限从 28rem 收到 26rem，平板和横屏不再铺得那么开。
- 像素天空仍然从屏幕顶端、两侧铺满，只是中间的头像、签名、对话和小剧场更靠里。
- 相关文件：`src/styles/components/home-mobile.css` 的 `.home-mobile-hero`。
