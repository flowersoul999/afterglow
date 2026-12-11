---
version: "v6.53.1"
date: 2026-12-11
time: "22:43"
type: improvement
description: 手记移入动态菜单，说说统一改名为日记
---

## 动态里，分开记录

- 桌面和手机导航的「动态」菜单现在同时包含「日记」与「手记」，取消单独的一级手记入口。
- 原「说说」统一改名为「日记」，同步更新置顶页、快捷入口、后台、编辑及管理按钮，手记页的日常记录入口也改为日记。
- 现有日记内容、评论与访问地址继续沿用，无需搬迁。
- 关键文件：`src/config/navBarConfig.ts`、`src/components/layout/MobileMenuSheet.astro`、`src/pages/moments.astro`、`src/components/editor/MomentDrawer.svelte`、`src/i18n/languages/zh_CN.ts`。
