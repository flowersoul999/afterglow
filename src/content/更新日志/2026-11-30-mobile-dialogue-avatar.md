---
version: "v6.34.0"
date: 2026-11-30
time: "11:10"
type: feature
description: 手机端首页加了会打字的对话框，头像换成自转粉环 + 上班状态胶囊
---

## 手机首页终于会说话了

桌面首屏那套「角色贴纸 + 想法泡泡」在手机上会和底部 Dock 抢位置，所以手机端一直只剩头像和简介。
这次在简介下面补了一块窗口式对话框，并把头像换成带描边环、带状态胶囊的样子。

### 对话框（`components/layout/HomeMobile.astro` + `utils/home-mobile-dialogue.ts`）

- **版式**：卡片左上角挂名牌页签（名字取 `hero.dialogue.speakers.host`），右上角三枚圆钮「分享 / 自动播放 / 收起」，正文逐字打出，右下角「下一句」。
- **节奏**：打字速度与自动播放停顿直接复用 `hero.dialogue.typingSpeed` / `autoDelay`，关掉文案只需把 `enabled` 设成 `false`，整块不渲染。
- **交互**：正在打字时点「下一句」先补全当前句，再点才翻页；末句之后回到首句；暂停自动播放后停在当前句。
- **收起 / 展开**：点 ✕ 收起，再点头像重新展开；分享优先调系统分享面板，不支持时复制链接并把「下一句」临时改成「链接已复制」。
- **降级**：`prefers-reduced-motion` 下不打字、不自动播放，整句直接呈现。

### 头像（`utils/home-mobile-avatar.ts` + `styles/components/home-mobile.css`）

- 头像外圈是一圈粉紫色的 conic 渐变环，8 秒绕一圈；整块轻微上下浮动，状态点持续呼吸。
- 胶囊文案随时间切换：落在 `homeConfig.workHours`（默认 9–18 点）内显示「上班中」，之外显示「休息中」，同时描边环整体降饱和。
- 配了不同的上下班头像（`avatarOnWork` / `avatarOffWork`）时会交叉淡入；两张指向同一张图时只渲染一张，不额外加载。
- 状态每分钟对一次本机时间，切回前台补一次，跨过上下班边界不用刷新。

样式全部集中在 `src/styles/components/home-mobile.css`，没有新增独立 CSS 文件；动效在 `prefers-reduced-motion` 下统一停用。
