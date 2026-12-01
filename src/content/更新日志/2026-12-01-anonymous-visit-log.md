---
version: "v6.36.1"
date: 2026-12-01
time: "19:20"
type: improvement
description: 后台访问统计补齐匿名区县级访问流水，并修复独立部署与上报延迟
---

## 访问统计能看到区县和访问时间了

- `/admin` 的「访问统计」现在可以查看匿名访问时间、页面、设备和 IP 归属地接口返回的区县，并按区县筛选。
- 页面访问先快速记录，之后再补充区县；定位接口暂时不可用时仍保留时间和页面信息。
- 不采集原始 IP、真实姓名或账号。区县来自网络归属地查询，可能受运营商、代理或 VPN 影响，不代表 GPS 位置。
- 部署时在 Cloudflare Worker 绑定 `VISIT_LOG` KV，并添加 `jojocode.cn/api/visit/*` 路由；详见 `docs/deploy-github-pages.md`。
