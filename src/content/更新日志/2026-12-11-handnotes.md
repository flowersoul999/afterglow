---
version: "v6.53.0"
date: 2026-12-11
time: "22:20"
type: feature
description: 新增手记入口和按年份整理的列表，给值得展开讲的日常留一个位置
---

## 开始写手记

- 导航新增「手记」，进入 `/notes/` 查看近况、生活随笔与折腾记录；头部展示一篇摘要，更早的内容按年份整理。
- 手记沿用文章的评论、搜索、归档与订阅，在后台「文章 → 新建」中把分类填写为「手记」或「手记/近况」即可。
- 草稿不会进入手记列表，没有已发布内容时显示空状态。说说继续记录日记，不需要迁移。
- 支持手机和深色模式；写作说明见 `docs/write-handnotes.md`。
- 关键文件：`src/pages/notes.astro`、`src/utils/handnotes.ts`、`src/styles/pages/handnotes.css`、`src/config/navBarConfig.ts`。
