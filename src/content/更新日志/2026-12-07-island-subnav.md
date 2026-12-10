---
version: "v6.42.0"
date: 2026-12-07
time: "13:50"
type: feature
description: 灵动岛二级导航改为紧凑横排与滑动高光
---

## 更轻的二级导航

- 图标和名称直接横排，取消重复箭头、图标方底和独立灰框，缩小展开面板。
- 共用高光随鼠标与键盘焦点移动，减少动态偏好关闭补间。
- 保留全部导航分组和原有跳转行为。
- 关键文件：`src/components/layout/DynamicIsland.astro`、`src/styles/layout/dynamic-island-local.css`、`src/utils/dynamic-island-controller.ts`。
