---
version: "v6.45.2"
date: 2026-12-10
time: "19:50"
type: improvement
description: 日常玻璃球移除下方面板，新增平滑转场与更丰富的像素生活场景
---

## 只留下一颗可以逛逛日常的玻璃球

- 去掉时段按钮、信息栏、声音与播放按钮和底部提示；拖动圆球或使用方向键切换时间，镜头里保留时钟。
- 切换场景时以缓动叠化和轻微景深位移衔接；快速反向拖动也能从当前画面继续过渡。
- 增加晨光、飞鸟、飘尘、咖啡热气、车窗多层城市、桌面小物、雨窗、书架、吉他及猫狗动作，镜外保留柔和环境色。
- 场景动画仅在组件可见时活动；减少动态偏好下使用静态场景，离开页面清理动画和监听。
- 关键文件：`src/components/features/PixelDay.astro`、`src/utils/pixel-day-renderer.ts`、`src/utils/pixel-day-controller.ts`。
