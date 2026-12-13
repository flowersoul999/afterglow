---
version: "v6.60.0"
date: 2026-12-14
time: "01:49"
type: feature
description: 日记新增随机翻阅、那年今日、照片墙、独立链接和可保存的月度与年度回顾。
---

## 翻翻过去的日记

- 从封面下方随机翻阅，遇到往年或一个月、三个月、半年前的同一天，还能点开「那年今日」。见 `src/components/moments/DiaryMemories.astro:7`。
- 点照片回到原日记。卡片底部的链接按钮可复制地址，打开后直接定位并高亮。见 `src/components/moments/MomentCard.astro:300`。
- 在回顾报告中切换年份和月份，查看记录天数、字数、照片、心情和回忆摘选，也能保存长图。见 `src/utils/diary-memories.ts:85`。
