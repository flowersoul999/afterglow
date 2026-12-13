---
version: "v6.59.0"
date: 2026-12-14
time: "01:39"
type: feature
description: 日记按月份分组，新增心情日历、记录统计和手机筛选栏。
---

## 翻看日记

- 封面下方显示日记总数和记录天数，置顶入口可预览最近一条。见 `src/pages/moments.astro:60`。
- 日历用小点标出有记录的日子，悬停可看摘要。点击日期或月份，再搭配心情、话题和搜索词查找日记。见 `src/pages/moments.astro:110`。
- 手机端直接从封面下方打开筛选，长日记可展开和收起。见 `src/components/moments/MomentCard.astro:195`。
