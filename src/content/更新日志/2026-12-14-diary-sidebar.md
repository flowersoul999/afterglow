---
version: "v6.60.1"
date: 2026-12-14
time: "01:58"
type: fix
description: 修复日记筛选栏出现双滚动条、日历最右一列被截断的问题。
---

## 日记筛选栏

- 搜索框和七列日期按侧栏宽度排列，较宽字体下也能看到周六。见 `src/styles/pages/moments-filter.css:23`。
- 窗口较矮时，随页面滚动即可看到底部话题。见 `src/pages/moments.astro:330`。
