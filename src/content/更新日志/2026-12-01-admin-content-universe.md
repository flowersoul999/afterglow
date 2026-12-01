---
version: "v6.36.0"
date: 2026-12-01
time: "17:25"
type: feature
description: 站长后台换成内容星轨，快速进入创作、浏览和编辑
---

## 内容星轨上线

- 进入后台即可看到当前内容分类的星轨、最近三条内容和新建入口；切换左侧分类，首页随之更新。
- 「搜索全部」打开完整内容列表；选中条目后，编辑器从右侧展开。原有草稿箱、批量提交和私有状态面板继续可用。
- 支持窄屏布局、昼夜主题和减少动态效果设置。

相关实现：`src/components/admin/AdminUniverse.svelte`、`src/components/admin/AdminApp.svelte`、`src/styles/pages/admin-universe.css`。
