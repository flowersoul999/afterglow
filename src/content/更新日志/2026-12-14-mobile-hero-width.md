---
version: "v6.58.3"
date: 2026-12-14
time: "00:38"
type: fix
description: 手机首页对话框恢复旧版宽度，「站长的一天」与它对齐
---

## 手机首屏恢复窄版

- 对话框和「站长的一天」的宽度上限从 26rem 收回到旧版对话框的 21rem。小屏幕仍按可用空间缩小，顶部风景保持满宽。
- 相关样式见 `src/styles/components/home-mobile.css` 的 `--hero-width`。
