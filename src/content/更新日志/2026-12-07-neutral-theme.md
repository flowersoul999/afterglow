---
version: "v6.43.0"
date: 2026-12-07
time: "14:00"
type: feature
description: 新增中性灰白的素白全局主题，保留旧背景风格
---

## 素白主题

- 以安静的浅灰背景、实色白色表面和墨灰文字组织页面，用少量雾蓝色提示链接与选中状态。
- 深色模式使用近黑背景和深灰表面；新主题不叠加彩色泡泡、背景渐变和玻璃高光。
- 桌面设置与移动端背景菜单可以选择「素白」，原暖纸、毛玻璃、黑白风格仍可切回。
- 素白使用完整配色；旧风格的色板偏好保留，切回时恢复。
- 关键文件：`src/styles/base/neutral-theme.css`、`src/utils/palette-controller.ts`、`src/components/layout/DynamicIsland.astro`。
