---
version: "v6.33.5"
date: 2026-11-29
time: "22:45"
type: improvement
description: 联系方式换新邮箱：全站邮箱入口从 QQ 邮箱改为 flowersoul0258@gmail.com
---

## 找我，请寄到这个地址

旧邮箱是企鹅家的，收信箱早就被广告塞满了；往后用 Gmail，随时欢迎来信。

- **页脚社交图标**：`src/config/footerConfig.ts:23` 的邮箱链接已指向 `mailto:flowersoul0258@gmail.com`。
- **页脚文字链接**：`src/config/footerConfig.ts:104` 的「邮箱」条目同步更新，页脚两个入口不会一个指东一个指西。
- **关于页 / 资料卡**：`src/config/profileConfig.ts:46` 的 Email 按钮同步替换 —— 也就是「通过下面的方式找到我」那张卡片。
- 全站已无旧地址残留：`grep -rn "3109581507" --exclude-dir=node_modules --exclude-dir=.git` 零命中。
- 邮箱保护插件 `src/plugins/rehype-email-protection.mjs` 不受影响，正文里的邮件地址仍会被混淆加密，防爬虫抓取。
