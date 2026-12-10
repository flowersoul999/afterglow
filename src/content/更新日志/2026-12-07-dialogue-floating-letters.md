---
version: "v6.38.0"
date: 2026-12-07
time: "00:49"
type: feature
description: 手机对话新增字迹悬浮落位与换句散落动画，收紧底部留白
---

## 字迹轻轻飘起，再落下来

- 台词逐字浮现、悬停后落到文字行，换句时旧字向下散落。
- 按词组与完整字素排版，减少断字和标点落在行首；预留句子高度，打字时卡片不跳动。
- 正文仍可点按补全，系统开启减少动态效果时直接显示全文。
- 去掉底部横线，缩短正文与工具区的空白，保留易于点按的按钮。
- 关键文件：`src/utils/home-mobile-dialogue.ts`、`src/styles/components/home-mobile.css`。
