# 部署：GitHub Actions → GitHub Pages → EdgeOne CDN

> 链路：`push main` → Actions 构建 → 上传 Pages 站点 → EdgeOne 边缘缓存回源
> 域名：`jojocode.cn`（站点 `siteConfig.site_url` 与此一致，`base` 保持 `/`）

## 为什么这么绕

| 环节 | 作用 |
|---|---|
| GitHub Actions | 构建。无次数限制，替代 EdgeOne Pages 每月 500 次的构建额度 |
| GitHub Pages | 托管静态产物，免费、无带宽账单 |
| EdgeOne CDN | 边缘缓存 + 国内可达性。纯 `github.io` 在大陆访问不稳定 |

关键在于：**`base` 不需要改成 `/afterglow/`**。站点是挂在自定义域名根路径下的，所以代码里那些 `/assets/...`、`/pio/...` 的根绝对路径全都成立，不用逐个改。

## 一、GitHub 侧

### 1. 工作流

`.github/workflows/deploy-pages.yml`，`push main` 或手动 `workflow_dispatch` 触发：

```
checkout → pnpm 9.14.4 + Node 22 → pnpm install --frozen-lockfile
→ configure-pages(enablement: true) → pnpm build → upload-pages-artifact(dist)
→ deploy-pages
```

首次运行前**必须手工**在仓库 `Settings → Pages → Build and deployment → Source` 选择 **GitHub Actions**，否则 `deploy-pages` 会报「Get Pages site failed」。本流程刻意**不使用** `configure-pages` 的 `enablement: true`——它需要 `pages: write` 之外的建站权限，`GITHUB_TOKEN` 会被拒（`Resource not accessible by integration`）。

若想用命令行一次搞定，可用有 admin 权限的 token 调 API：

```bash
curl -X POST -H "Authorization: Bearer $TOKEN" \
  https://api.github.com/repos/flowersoul999/afterglow/pages \
  -d '{"build_type":"workflow"}'
```

### 2. 自定义域名

`public/CNAME` 内容为 `jojocode.cn`，随产物一起发布，GitHub Pages 据此识别自定义域名。**不需要**在 Settings 里再填一遍，但建议去 `Settings → Pages → Custom domain` 确认已识别，并勾选 `Enforce HTTPS`（在 EdgeOne 证书就绪后）。

### 3. 环境变量

构建读取 11 个 `PUBLIC_*`，**全部可选**——缺任何一个都不会让构建失败，只会让对应功能静默降级。在 `Settings → Secrets and variables → Actions → New repository secret` 逐个添加：

| 名称 | 用途 | 不配的后果 |
|---|---|---|
| `PUBLIC_AMAP_KEY` | 高德地图 Web端(JS API) Key | 「足迹」页地图不显示 |
| `PUBLIC_AMAP_KEY_PLACES` | 高德地图 Web服务 Key（地点搜索） | 足迹地点搜不出坐标 |
| `PUBLIC_UMAMI_BASE` | 自建 Umami 实例地址 | 统计脚本不加载 |
| `PUBLIC_UMAMI_WEBSITE_ID` | Umami 站点 ID | 首页统计空白 |
| `PUBLIC_UMAMI_SHARE_ID` | Umami 公开分享 ID（免账号密码拉数据） | 首页访客数走 API 代理，可能空白 |
| `PUBLIC_UMAMI_USERNAME` | Umami 账号（服务端代理拉数用） | 同上 |
| `PUBLIC_UMAMI_PASSWORD` | Umami 密码（同上） | 同上 |
| `PUBLIC_WALINE_SERVER` | Waline 后端地址 | 文章评论、留言板和浏览量不可用 |
| `PUBLIC_IMAGEBED_URL` | 可选的 CloudFlare ImgBed 回退地址 | 不影响本地相册，只停用远端回退 |
| `PUBLIC_IMAGEBED_API_TOKEN` | 仅含 `list` 权限的 ImgBed Token（浏览器可见） | 同上 |
| `PUBLIC_TTS_SERVER` | 朗读服务后端地址 | 文章「朗读」按钮不可用 |

> 已从工作流移除 `PUBLIC_BIXYH_QJHXRZP_HR`、`PUBLIC_IMAGEBED_AUTH_CODE`、`PUBLIC_IMAGEBED_FOLDER`：这三者在 `src/` 中从未被 `import.meta.env` 读取，属于上游遗留。
> 相册默认读取 `public/assets/images/albums/`，管理步骤见 `docs/manage-local-albums.md`。图床只作可选回退，部署步骤见 `docs/deploy-cloudflare-imgbed.md`；`PUBLIC_IMAGEBED_API_TOKEN` 会进入浏览器产物，绝不能授予上传、删除或管理权限。

清单来源见根目录 `.env.example`。评论与留言统一走 Waline，服务端部署和数据库初始化见「四、评论与留言」。

## 访问统计的区县级流水（可选）

后台 `/admin` 的「访问统计」包含匿名访问流水：记录时间、页面、设备和 IP 归属地查询返回的区县，不采集原始 IP、真实姓名或账号。区县结果可能因运营商登记、代理/VPN 而有偏差，不能代表 GPS 位置。前端先记录访问，再异步补充区县；第三方定位服务不可用时仍能保留访问时间和页面。

启用步骤：

1. Cloudflare 控制台 → Workers & Pages → 对应 Worker → Settings → Bindings，为 `VISIT_LOG` 绑定一个 KV Namespace。
2. Triggers → Routes 添加 `jojocode.cn/api/visit/*`。该 Route 与 `/api/auth/*`、`/api/github/*`、`/api/private/*` 分开；不要配置成整段 `/api/*`。
3. 将仓库 `cloudflare-worker/index.js` 全文重新部署到 Worker。
4. 访问博客任一非后台页面，再登录 `/admin` →「访问统计」查看流水。列表读取仍由站长登录 Cookie 保护。

KV 未绑定时，后台会提示缺少 `VISIT_LOG`。首次启用前的访问不会补录。

## 二、EdgeOne 侧

### 站点加速配置

| 项 | 值 | 说明 |
|---|---|---|
| 加速域名 | `jojocode.cn` | |
| 源站类型 | 域名 | |
| 源站地址 | `flowersoul999.github.io` | 不要带路径、不要带 `https://` |
| **回源 HOST** | `jojocode.cn` | ⚠️ **最容易踩的坑**：必须填自定义域名，不能是 `github.io` |
| 协议 | HTTP 回源（或「协议跟随」） | GitHub Pages 对自定义域名的证书签发依赖 DNS 指向它，DNS 指向 EdgeOne 时通常签不下来，所以回源用 HTTP 更稳 |
| 缓存 | 静态资源长缓存，HTML 短缓存 | 见下 |

**为什么回源 HOST 必须改**：GitHub Pages 用 Host 头定位站点。不填 `jojocode.cn`，请求会被当成 `flowersoul999.github.io/` 的根站点处理，直接 404 或落到用户主页。

### DNS

```
jojocode.cn  CNAME  <EdgeOne 分配的加速域名>（如 xxx.eo.dnse2.com）
```

⚠️ `jojocode.cn` 是**裸域**，按 DNS 规范不能直接挂 CNAME。要么加一条 `@` 的 A/ALIAS（EdgeOne 会给出目标 IP），要么把站点挂到 `www.jojocode.cn` 再把裸域 301 过去。

### 缓存策略建议

| 路径 | 策略 |
|---|---|
| `/_astro/*`、`/pagefind/*` | 长缓存（内容哈希命名，可 `max-age=31536000`） |
| `/*.html`、`/` | 短缓存或 `no-cache`，保证更新即时可见 |
| `/api/*`、`/friends-status.json` | 不缓存 |

## 三、验证

```bash
# 1. Pages 是否上线（未绑域名前）
curl -I https://flowersoul999.github.io/afterglow/

# 2. 自定义域名 + 边缘缓存
curl -skI https://jojocode.cn/ | grep -iE "EO-Cache-Status|Server|Content-Length"
# 期望看到：Server: edgeone ...、EO-Cache-Status: Cache Hit / Miss / Refreshed

# 3. 回源 HOST 是否正确（首页应有站点标题，而不是 GitHub 404）
curl -s https://jojocode.cn/ | grep -o "<title>[^<]*</title>"
```

## 四、评论与留言（Waline）

文章评论、`/life/guestbook/` 对话式留言和文章浏览量统一使用 **Waline**。博客仍部署在 GitHub Pages；Waline 服务端独立部署到 Vercel，数据存储在 Neon PostgreSQL。

### 1. 部署 Waline 服务端

1. 打开 Waline 官方 Vercel 部署页，点击部署按钮，并用 GitHub 登录 Vercel。
2. 输入项目名，例如 `jojostar-waline`，创建 Vercel 项目。首次部署可能因数据库尚未连接而返回 500，这是正常现象。
3. 在 Vercel 项目的 `Storage` 中选择 `Create Database`，数据库提供商选择 `Neon`。
4. 创建数据库并连接到当前 Vercel 项目。
5. 点击 `Open in Neon`，进入 `SQL Editor`，执行 Waline 官方 `waline.pgsql` 建表脚本。
6. 回到 Vercel 的 `Deployments`，对最新部署执行 `Redeploy`。
7. 部署状态变为 `Ready` 后，点击 `Visit`。得到的地址（例如 `https://jojostar-waline.vercel.app`）就是 Waline 服务地址。

官方步骤：`https://waline.js.org/guide/deploy/vercel.html`

### 2. 配置服务端环境变量

在 Vercel 项目的 `Settings → Environment Variables` 添加：

| 名称 | 值 | 说明 |
|---|---|---|
| `SITE_NAME` | `jojostar` | Waline 后台显示的站点名 |
| `SITE_URL` | `https://jojocode.cn` | 博客正式地址 |
| `SECURE_DOMAINS` | `jojocode.cn` | 只允许正式站点调用；不带协议 |
| `COMMENT_AUDIT` | `true` | 新留言先进入审核，和留言板公告保持一致 |
| `DISABLE_REGION` | `true` | 不在前台展示访客归属地 |

修改环境变量后必须再次 `Redeploy` 才会生效。数据库连接变量由 Vercel 连接 Neon 时自动注入，不要把数据库 URL、密码或 Token 写进博客仓库。

### 3. 注册管理员

访问 `<Waline 服务地址>/ui/register`，注册第一个账号。Waline 会把首位注册用户设为管理员。完成后从 `<Waline 服务地址>/ui` 登录后台，可审核、编辑和删除留言。

首位管理员注册完成后，不要把后台账号密码写入 `.env`、GitHub Actions 或仓库文件。

### 4. 接入 GitHub Pages

进入博客仓库：

`Settings → Secrets and variables → Actions → Secrets → New repository secret`

新增：

```text
Name: PUBLIC_WALINE_SERVER
Secret: https://你的-waline-项目.vercel.app
```

地址不要填写 `/ui`，建议不带末尾斜杠。`.github/workflows/deploy-pages.yml` 已在构建时注入该 Secret，保存后手动运行一次 `Deploy to GitHub Pages`，或推送一次 `main` 触发部署。

本地调试时复制 `.env.example` 为 `.env`，填写同一个 `PUBLIC_WALINE_SERVER`。

### 5. 验证

1. 打开 `/life/guestbook/`，确认不再显示“Waline 服务地址未配置”。
2. 用游客昵称和邮箱发送一条留言，页面应显示“审核中”。
3. 登录 Waline `/ui` 审核留言，刷新留言板后应公开显示。
4. 打开任意文章页，确认文章评论区使用同一套 Waline 服务。
5. 检查浏览量是否能正常读取；文章列表只读计数，不会把列表页访问误记为文章访问。

## 五、已知坑

1. **回源 HOST 忘记改** → 全站 404 或显示 GitHub 404 页。这是该方案最高频的故障。
2. **裸域 CNAME** → DNS 服务商拒绝保存。用 ALIAS/ANAME，或改用 `www`。
3. **构建产物 173 MB / 828 文件** → 远低于 Pages 的 1 GB 站点上限，但首次部署上传较慢属正常。
4. **`pagefind` 索引** → 由 `pnpm build` 的最后一步生成在 `dist/pagefind/`，漏掉这一步搜索会空。
5. **本地跑 Biome 报一堆假错** → 见 `.gitattributes` 里的行尾契约；Windows 检出若不是 LF，Biome 会把每行都判成格式不符。
6. **部署后页面卡骨架屏 / `Failed to fetch dynamically imported module`** → 不是服务器坏了，是浏览器拿着缓存里的旧 HTML 去要**已被删除的旧哈希 chunk**。GitHub Pages 每次部署整体替换产物，而 HTML 带 `Cache-Control: max-age=600`。临时解法：`Ctrl+Shift+R` 强刷；根治见下一节。

## 六、让 HTML 不被浏览器缓存（强烈建议）

### 为什么会出问题

GitHub Pages 对所有文件都发 `Cache-Control: max-age=600`，**包括 HTML**。而 `/_astro/*.js` 带内容哈希，每次构建都会变：

1. 访客在部署前加载了页面，HTML 进浏览器缓存（有效 10 分钟）
2. 部署完成，旧哈希的 chunk 全部消失
3. 访客在 10 分钟内再访问 → 用缓存 HTML 里的旧路径请求 chunk → **404**
4. Astro 的 `astro-retry` 会带上 `?astro-retry=<ts>` 重试，但文件已经不存在，重试必然失败 → 页面永久停在骨架屏

已实测：旧 `GuestbookChat.B5ao4h0M.js` 返回 404，新 `GuestbookChat.BKZAQa5y.js` 返回 200，同一时刻并存。

### 修法：Cloudflare 响应头转换规则

让 HTML 每次回源校验（304 很廉价），带哈希的静态资源继续走 10 分钟缓存，两者互不影响。

> **注意**：这里必须用 **Transform Rules → Modify Response Header**，不能用 Cache Rules。Cache Rules 只管 Cloudflare 边缘是否缓存，改不了发给浏览器的 `Cache-Control`。官方文档也明确写了：响应头转换规则改 `cache-control` **不会**影响 Cloudflare 自身的缓存判定（HTML 本来就是 `cf-cache-status: DYNAMIC`，不缓存）。

**操作路径**：Cloudflare → 选中 `jojocode.cn` → `Rules` → `Transform Rules` → `Modify Response Header` → `Create rule`

| 项 | 值 |
|---|---|
| Rule name | `HTML no-cache` |
| When incoming requests match | **Custom filter expression** |
| Field | `URI Path` |
| Operator | `does not contain` |
| Value | `.` |
| Then | **Set static** |
| Header name | `cache-control` |
| Header value | `no-cache` |

表达式等价于 `not (http.request.uri.path contains ".")`。**用 URI 路径做判断而不是 `http.response.content_type`**——响应头规则的筛选阶段对 `http.response.*` 字段的支持受限，路径判断在任何阶段都可用。

站点用的是无扩展名的干净 URL（`/`、`/about/`、`/life/guestbook/` 都不含点），而所有静态资源都带扩展名（`/_astro/x.js`、`/assets/x.webp`、`/rss.xml`），所以这条规则正好只命中 HTML。

创建后重新部署一次或 Purge Cache，然后用下面命令确认：

```bash
curl -sI https://jojocode.cn/about/ | grep -i cache-control   # 期望 no-cache
curl -sI https://jojocode.cn/_astro/ 2>/dev/null | head -1     # 资源不受影响
```

## 七、站长登录（Cloudflare Worker）

> 2026-11-04 新增。站内编辑要先确认「你是站长」。

### 为什么必须先有个 Worker

站点是**纯静态**的 GitHub Pages，任何地方都跑不了代码。而 GitHub OAuth 换 `access_token` 有两个硬前提：

1. 需要 `client_secret` —— 不能放前端，浏览器里的一切都是公开的；
2. GitHub 的 token 端点**不支持跨域** —— 浏览器根本发不出这个请求（Decap CMS 这类工具必须挂 OAuth 代理就是这个原因）。

所以「纯静态站也能点一下 GitHub 登录」是不成立的。Worker 只补上缺的那块「能跑代码的地方」，**只接管 `/api/*`**，GitHub Pages 保持原样，两者互不干扰。

### 1. 建 GitHub OAuth App

<https://github.com/settings/developers> → **OAuth Apps** → **New OAuth App**

| 字段 | 值 |
|---|---|
| Application name | 随意，比如 `jojocode 站内编辑` |
| Homepage URL | `https://jojocode.cn` |
| Authorization callback URL | `https://jojocode.cn/api/auth/callback` ← **必须一字不差** |

建完记下 **Client ID**；点 **Generate a new client secret** 记下 **Client secret**（只显示一次）。

### 2. 部署 Worker

Cloudflare 控制台 → **Workers & Pages** → Create → **Worker**（不同版本入口名可能叫 `Create application` / `Start with Hello World!`）→ 起个名字比如 `jojo-auth` → Deploy。

然后在 Worker 详情页点 **Edit code**，把仓库里 `cloudflare-worker/index.js` 的**全文**粘进去 → **Deploy**。

> 不需要 `wrangler`、不需要 CLI、不用装任何东西。Worker 不是 npm 依赖，不参与 `pnpm build`。

### 3. 配两个 Secret

Worker 详情页 → **Settings** → **Variables and Secrets** → Add：

| 名称 | 值 | 类型 |
|---|---|---|
| `GITHUB_CLIENT_ID` | 第 1 步的 Client ID | Text 或 Secret 都行 |
| `GITHUB_CLIENT_SECRET` | 第 1 步的 Client secret | **务必选 Secret**（加密存储） |

可选变量：

| 名称 | 默认 | 说明 |
|---|---|---|
| `OWNER_LOGIN` | `flowersoul999` | 换站长时改这个，不用改代码 |
| `AUTH_SECRET` | 由 client_secret 派生 | Cookie 加密密钥的额外盐 |
| `SITE_ORIGIN` | 请求的 origin | 一般不用配，线上自动是 `https://jojocode.cn` |

> ⚠️ 不要给这两个变量加 `PUBLIC_` 前缀 —— 那是给 Astro 构建期用的，带 `PUBLIC_` 的会被打进前端产物。

### 4. 挂 Route（最容易出错的一步）

Worker 详情页 → **Settings** → **Triggers** → **Routes** → **Add route**，加 **两条**（Zone 都选 `jojocode.cn`）：

```
jojocode.cn/api/auth/*
jojocode.cn/api/github/*
```

⚠️ **不要图省事写成 `jojocode.cn/api/*`**。站点自己有 `/api/calendar.json`、`/api/home-stats.json`、`/api/knowledge-graph.json` 三个静态端点（由 `src/pages/api/*.json.ts` 生成，首页统计、日历、知识图谱都靠它们），`/api/*` 会把它们一起吞进 Worker，表现是**首页统计和日历静默变空** —— 不报错，就是没数据，排查起来很费劲。

更不要写成 `jojocode.cn/*`，那会让整站都变 404。

> Worker 代码里有防呆：收到不属于自己的路径会返回一段带说明的纯文本 404。但那是兜底，别依赖它。
>
> 前提：`jojocode.cn` 的 NS 要指向 Cloudflare 且代理开启（橙云）。本项目已经满足。

### 5. 验证

```bash
# 预期 302 到 github.com，并带回一个 jojo_oauth_state Cookie
curl -sI https://jojocode.cn/api/auth/login | grep -iE "HTTP/|location|set-cookie"

# 预期 401（未登录）
curl -s -o /dev/null -w "%{http_code}\n" https://jojocode.cn/api/auth/me

# 预期 200（站点本身没被 Worker 影响）
curl -sI https://jojocode.cn/ | head -1
```

浏览器实测：打开首页 → 鼠标移到左上角 `JOJOSTAR` → 资料卡里点「登录」→ 弹窗里点「使用 GitHub 登录」→ GitHub 点 Authorize → 回到站内看到绿色提示「GitHub 登录成功」，每条说说 hover 出现编辑/删除。

### 排障

| 现象 | 原因 |
|---|---|
| 点登录提示「登录服务未部署」 | Worker 没部署，或 Route 没加 / 加错 |
| 整站 404，页面上写着「这个 Worker 只接管 /api/auth/*」 | Route 被配成了 `jojocode.cn/*` |
| 点登录提示「还没配 GitHub OAuth」 | 第 3 步两个 Secret 没填，或填完没重新 Deploy |
| GitHub 报 `redirect_uri_mismatch` | 第 1 步 Callback URL 和 `https://jojocode.cn/api/auth/callback` 不一致 |
| 回跳后仍是未登录 | Cookie 没写进去：必须走 HTTPS；用 `*.workers.dev` 测试域名登录时也会失败（callback 域名对不上） |
| 提示「这个 GitHub 账号不是站长」 | 登录的账号不是 `flowersoul999`，判定在服务端 |

改完 Worker 代码想在本地验证，跑 `node .workbuddy/preview/test-worker.mjs`（24 项断言，不依赖外网）。
