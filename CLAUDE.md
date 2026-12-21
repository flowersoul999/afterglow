# CLAUDE.md — Firefly 博客工程规范

> 本文件是 AI 助手在本仓库中工作的唯一权威指令。所有开发行为必须遵守以下规范。

---

## 0. 常用命令

| 命令 | 说明 |
|------|------|
| `pnpm dev` / `pnpm start` | 本地开发（astro dev） |
| `pnpm build` | 生产构建：生成图标 → astro build → pagefind 索引（**推送线上 / 大改动前必跑，日常小改不必**，见第 18 节验证分级） |
| `pnpm preview` | 预览构建产物 |
| `pnpm check` | astro check（类型 + 诊断）；比重跑 build 快，大改动时先用它兜底 |
| `pnpm type-check` | tsc --noEmit 类型检查 |
| `pnpm lint` / `pnpm format` | Biome 检查自动修复 / 格式化（针对 ./src） |
| `pnpm new-post` | 交互式新建文章（scripts/新建文章） |
| `pnpm icons` | 重新生成图标（scripts/生成图标，build 自动前置执行） |
| `pnpm compress-images` | 压缩图片（`--dry-run` 预检）；另有 rename-images / import-wallpapers 图片脚本 |
| `pnpm compress-albums` / `pnpm compress-albums:dry` | 递归转换本地相册图片为 WebP（质量 80；执行前先 dry-run） |
| `pnpm test:album` | Node 内置测试：本地相册扫描、URL 编码与路径越界防护 |
| `pnpm test:media` | Node 内置测试：说说正文媒体的拆分 / 拼装 / 拖动排序（`src/utils/moment-media.test.ts`） |
| `pnpm cli` | 仓库工具 CLI（scripts/cli.js） |
| `pnpm cli cover [--dry-run] [--limit=N] [--force] [--only=分类] [--provider=dashscope\|gemini\|mock]` | AI 批量生成文章封面（scripts/生成封面，黑板粉笔手绘风，详见第 2 节「文章封面生成」） |
| `pnpm cli desc` | AI 批量补全文章摘要（scripts/生成摘要，需 `DASHSCOPE_API_KEY`） |
| `node scripts/友链截图/index.mjs [友链id] [--force]` | 站点截图（Playwright，伪装真实浏览器/字体+网络空闲等待/3 次尝试；产物 public/assets/friends-shots/{id小写}.webp；Action 每周日全量 + push friends 变化自动跑） |
| `node scripts/友链状态检测/index.mjs` | 友链延迟检测（产物 public/friends-status.json；Action 每天自动跑） |
| `bash "scripts/TTS服务/自测.sh"` | 服务器上自测朗读服务（见 `docs/deploy-edge-tts.md`） |

> 包管理器仅限 pnpm（preinstall 强制 `only-allow`）。主项目无通用测试框架；本地相册扫描使用 Node 内置测试。常规验证 = `pnpm dev` 浏览器实测 +（推送线上 / 大改动时）`pnpm build` + `pnpm check`。**日常小改不必每次构建**，分级规则见第 18 节。

---

## 1. 项目概览

| 项 | 值 |
|---|---|
| 名称 | Firefly v6.6.13 — "jojostar"（jojo 的个人博客） |
| 框架 | Astro 7.1.6 + Svelte 5 + Tailwind CSS v4 |
| 包管理 | pnpm 9.14.4 (ESM, `preinstall` 强制) |
| 运行时 | Node.js >= 22 |
| 部署 | **GitHub Pages**（Actions `deploy-pages.yml`：push `main` → `pnpm build` → 上传 Pages，域名 jojocode.cn，见 `docs/deploy-github-pages.md`；`public/CNAME` 必须保留）。`build.yml` 并存作 CI 质量门。⚠️ `docs/deploy-edgeone-pages.md` 是从上游搬来的残留文档，方案从未执行，别照着操作 |
| 线上 | https://jojocode.cn/ |
| 仓库 | `flowersoul999/afterglow`（main） |
| Umami 统计 | 追踪脚本默认 `https://cloud.umami.is/script.js`，网站 ID 来自 Actions 变量 `PUBLIC_UMAMI_WEBSITE_ID`；首页「访问轨迹」靠**公开分享码**实时取数（`PUBLIC_UMAMI_SHARE_ID`，默认值已写在 `siteConfig.ts`，非密钥）。⚠️ Cloud 的**读数接口在 `/analytics/us/api/…`**，与脚本根路径不同，由 `umamiAnalytics.apiBase` 自动推导，别拿脚本地址直接拼 `/api/share`（会 404）。纯静态托管下 `/api/home-stats.json` 只是构建时快照，不能作为数据源 |
| 后台 | PagesCMS 自托管方案（**当前未部署**；配置声明在仓库根 `.pages.yml`，部署步骤见第 19 节） |
| 附属服务 | 相册默认使用仓库本地静态图片，不依赖图床；CloudFlare ImgBed 仅保留可选回退。TTS / 后台 CMS 目前未部署，配置留空自动降级 |
| 来源 | Fork 自 CuteLeaf/Firefly ← saicaca/fuwari，已深度定制为「jojostar」独立站点 |

> ⚠️ **Astro 版本已升级至 7.x**（`feat/astro-7-upgrade` 已合并），勿再按 6.4.x 文档操作。

---

## 2. 目录结构

**公开文章（2026-12-11）**：`src/content/文章/工程实践/` 当前仅发布 Git 入门和 Windows 快速设置排障两篇；封面与正文图片存放在 `public/assets/images/posts/` 下的同名文章目录。

```
src/
├── assets/images/       # 头像、封面等构建时图片
├── components/          # 按功能域组织的组件（197 个 .astro / .svelte 文件）
│   ├── admin/           # 站内后台 /admin：AdminApp 像素小屋工作台 / AdminList 内容列表 / AdminEditor 编辑器 / AdminBatchQueue 待提交队列 / AdminStatusBoard 私有状态面板 / AdminAnalyticsBoard 访问统计看板（Umami 聚合 + Cloudflare KV 匿名区县流水）（旧版星轨组件已停用）
│   ├── analytics/       # GA, Clarity, Umami (3)
│   ├── comment/         # 评论系统：index + 5 种后端 + 2 个弹窗组件（Waline 树形回复 pid/rid/at + 表情 :item: 标记，昵称/邮箱必填） (9)
│   ├── common/          # 跨域共享基础组件 (17)
│   ├── controls/        # 交互控件：搜索、归档三视图树（ArchivePanel/ArchiveTree）、主题、Dock (8)
│   ├── editor/          # 站长在线编辑（2026-11-03，11-04 改 GitHub OAuth，11-07 补手机菜单入口）：EditorNavButton 桌面资料卡入口 / EditorMobileMenuEntry 手机导航菜单末项 / EditorLoginModal OAuth 登录 / MomentDrawer 说说抽屉 / EditorRoot 常驻外壳（唯一 import editor.css 的地方） (5)
│   ├── features/        # 独立功能模块 (26, 含 music-visualizer/、ArticleTtsPlayer.svelte 文章朗读播放器、MusicPlayerWidget.astro 左下角唱片播放器、HomeWelcomeToast.astro 首页欢迎弹窗、PixelDay.astro 关于我日常玻璃球)
│   ├── layout/          # 布局组件：Navbar, DynamicIsland(参考站源码 + 本站设置适配), ProfileCardSiteAvatar, Footer(DoodleCrewFooter.svelte), SideBar, HomeHero(参考站版), HeroMosaic, HeroDialogue, HomeBlinds, HomeMobile, HomePixelSky（像素海湾）, HomeBookScene（海湾书封）, HomeMita（表情头像）, HomeCategoryFolders（分类文件夹）, MobileMenuSheet, MenuCottage（像素窗景）, MenuPixelIcon（菜单图标）... + doodle-crew-footer/ (42)
│   ├── misc/            # License, RelatedPosts, SharePoster (3)
│   ├── moments/         # 动态卡片与评论弹窗
│   ├── pages/           # 页面级组件：bangumi, books（Bookshelf/BookCard：3D 书本卡片 + 影视页同款胶囊筛选（分类+读过/在读/想读）+ ClientPagination 分页 8/6 本每页，SSR 隐藏非首页防闪烁）, interview（面经列表/详情）, movies-games, music (11)
│   ├── skills/          # 七张技能图（18，2026-10-29 自 jojo! 站迁入）：SkillTree.svelte 是**唯一引擎**（83KB：依赖分层/连线/水位/解锁判定），Cs/Backend/Agent/English/Finance/Music 六套只是换数据 + 换等级体系的包装；CultivationPanel（修为条）/ RealmGate（境界门禁）/ BreakthroughRite（突破仪式）/ StoryInbox + SagaLibrary（飞剑传书 + 话本）/ CultivationDock（右下角浮标）/ RecordPanel + 三个 *RecordPanel（修行录属性面板）/ SkillGraphSwitch.astro（页间切换条）
│   └── widget/          # 侧栏 Widget (27)
├── config/              # 站点配置（33 个 .ts，含 homeDialogueConfig.ts 分支台词；index.ts barrel export）
├── constants/           # 常量：页面尺寸、主题模式、图标、链接预设
├── data/                # 技能图数据层（29 个 .ts，2026-10-29 迁入）：七套 Skills（依赖图）+ Icons（内联 SVG path，不依赖图标集）+ Checks（勾选清单）三件套；cultivation.ts 是修为体系（四图 key/境界/属性/解锁），cultivationStories.ts 是故事文本，saga.ts + saga/{types,vol1-4} 是四卷话本
├── lib/                 # sfx.ts —— WebAudio 程序化合成音效（斩妖/连斩/突破/传书），**不塞 mp3**，静音开关存 localStorage
├── content/             # Astro Content Collections（12 个集合；集合键名 posts/spec/moments/bangumi/places/album/daohang/ziyuan/friends/tombstones/changelog/interview —— **键名是英文，不随磁盘目录改名，getCollection() 一律用键名**）
│   ├── 文章/ 页面/ 动态/ 影视/ 足迹/ 相册/ 导航/ 资源/ 更新日志/   # 对应集合键 posts/spec/moments/bangumi/places/album/daohang/ziyuan/changelog
│   ├── 面经/            # interview 集合：**独立内容板块**，路由 /interview/，不参与文章列表/归档/RSS
│   │                    # 目录即分类：面经/<大类>/<子分类>/xxx.md（当前只有 八股文/{智能体,检索增强,大模型,工具调用,项目实战}，108 篇）
│   │                    # 加新大类只需建文件夹，页面自动生成；树逻辑见 src/utils/interview-tree.ts
│   ├── 页面/            # spec 集合：about.mdx 为组件化 Q&A，friends.md 渲染进 /friends/；guestbook.md 为旧留言板说明内容，当前聊天页不渲染
│   ├── 友链/            # friends 集合；子目录 友链/墓碑/ 为 tombstones 集合（friends 的 glob 已加 `!墓碑/**` 排除，否则墓碑文件会被 friends 集合收进去导致 zod 校验失败）
│   └── 笔记本归档/      # ⚠️ 不在任何集合内（2026-10-20 笔记功能下线）：私人笔记 78 篇 + 7 个 _index.json，已写入 .gitignore，只留在本地 Obsidian 库，**不进 git、不参与构建**
│   # ⚠️ src/content 本身还是一个独立 git 仓库（私人内容备份，内含 .git）→ 详见第 23 节
├── i18n/                # 界面文案（2026-10-20 起单语言：只有 zh_CN；留言板交互文案也必须走这里）
│   └── languages/       # zh_CN.ts
├── layouts/             # Layout.astro (591行), MainGridLayout.astro (305行)
├── content/notes/       # Obsidian 笔记（不发布；2026-10-08 从 src/notes 并入，Obsidian 库根 = src/content）
├── pages/               # 路由（45 个文件；新增 notes.astro 手记列表；admin.astro = 站长后台，整页进入不参与 Swup）
│   ├── api/             # JSON API (4)：allPostMeta.json.ts, calendar.json.ts, home-stats.json.ts, knowledge-graph.json.ts
│   ├── album/ bangumi/ books/ categories/ interview/ life/ moments/ posts/ // moments/[slug] 已删除
│   ├── **技能图七页**（2026-10-29 迁入，均为扁平单层路由）：
│   │   cs(计算机基础) / skills(前端) / backend / agent / music / english / finance
│   │   ⚠️ 七页共用页型 `skills`（page-type.ts 的 SKILL_GRAPH_PATHS 精确匹配），
│   │   MainGridLayout 的 NO_SIDEBAR_PAGE_TYPES 已收，宽度与 overflow: clip 在
│   │   styles/features/no-sidebar-pages.css。改这几页的左右留白只动那一处。
│   └── 404, about, archive, apps, changelog, circle, debug-urls, friends,
│       guestbook, movies-games/, projects, search,
│       sponsor, rss, robots.txt, og
├── plugins/             # 自定义 remark/rehype 插件 (10)
├── styles/              # CSS 样式（96 个文件，新增 pages/handnotes.css；含 dynamic-island.css 参考站原版 + dynamic-island-local.css 本站适配层）
│   ├── tokens/          # 设计令牌：colors, breakpoints, animation, z-index
│   ├── base/            # reset, utilities
│   ├── components/      # 组件样式
│   ├── features/        # 功能样式（含 tts-player.css 文章朗读播放器、music-player.css 左下角唱片播放器）
│   ├── layout/          # 布局样式
│   ├── pages/           # 页面样式
│   ├── transitions/     # Swup 过渡动画
│   └── vendor/          # 第三方覆盖
├── types/               # TypeScript 类型：config.ts, bangumi.ts, guestbook-chat.ts
└── utils/               # 工具函数（105 个文件，新增 handnotes.ts / handnotes.test.ts；含 home-dialogue-pages.ts（米塔台词分段）与 pixel-day*（剧情与转场模型、人物动作、宠物、世界场景、渲染、控制器及 Node 测试） / local-album 本地相册扫描 / changelog / tag-graph / tts-text / umami-client（Umami 分享接口读数封装，后台访问统计看板与首页数据卡片共用）/ visit-client（匿名区县流水上报与后台读取）/ music-player-controller / home-hero-* / home-blinds-* / dynamic-island-controller / island-physics / island-pet / swup-lifecycle 等；旧 navbar-dynamic-island 已删除）
    ├── 8 个控制器模块   # 见第 10 节
    ├── editor/          # 站长编辑（2026-11-03，11-04 后台化）：github-client.ts（会话 + Contents 读写删 + 列目录，全走 /api 代理）、editor-store.ts（登录态，store 契约）、editor-ui.ts（弹窗开合）、moment-serializer.ts（说说 md 解析/序列化，抽屉专用）、content-serializer.ts（**通用 frontmatter，保序保留**，后台用）、content-repo.ts（列集合/生成路径/撞名重试）、private-client.ts（**私有仓库通道**，`/api/private/*`，「状态」专用）、status-serializer.ts（状态 json ↔ 记录，photos 存相对路径）
    └── 33 个业务工具    # content-utils, category-tree（文件夹即分类，多级 `a/b` 推导 + CategoryNode 树）, date-utils, image-utils, url-utils, tts-text（朗读正文提取）...

# 根目录其他重要文件
.pages.yml                # PagesCMS 后台配置（9 集合声明，见第 19 节）
.claude/settings.json     # 命令白名单（分类器不可用时不卡 Bash）
pagefind.yml              # Pagefind 索引排除配置（katex、搜索面板等）
scripts/                  # 开发脚本：12 个中文命名脚本目录（生成图标/新建文章/生成摘要/生成封面/转WebP/添加导航/下载影视/下载音乐/回填友链字段/友链截图/友链状态检测/TTS服务）+ cli.js、vision.mjs（图片识别）、compress-images.mjs、rename-images.mjs、import-wallpapers.mjs、check-svelte-warnings.mjs（脚本清单见第 0 节；生成封面 见第 2 节「文章封面生成」；TTS服务 为 edge-tts 朗读服务，部署产物，教程见 docs/deploy-edge-tts.md）
docs/                     # 使用/部署文档（含 manage-local-albums.md / deploy-cloudflare-imgbed.md / deploy-pagescms-vercel.md 等）+ ssh-hardening.md + superpowers/{specs,plans} + prototypes/（独立 HTML 交互方案图，不参与站点构建）
cloudflare-worker/        # ⚠️ 站长登录用的 Cloudflare Worker（2026-11-04）：只接管 /api/*。
                          # **唯一有服务端逻辑的地方**，不参与 Astro 构建、不是 npm 依赖，
                          # 靠 Cloudflare 控制台粘贴 index.js 部署（Route: jojocode.cn/api/*）。
                          # 接口：/api/auth/{login,callback,me,logout} + /api/github/{file,blob,tree,batch}。
                          # 站点本身仍是 GitHub Pages 托管，两者互不干扰。说明见第 24 节
```

**素白全局主题（2026-12-07）**：新增 `neutral` 背景值，设为新访客默认风格（已保存的旧选择不强制覆盖）。`styles/base/neutral-theme.css` 经 main.css 加载，集中提供灰白 / 近黑两套语义色、实色卡片和浮层样式，抑制灵动岛玻璃亮边；旧风格由 data-backdrop 隔离保留。卡片强制透明 / 黑线框的旧规则排除 neutral。桌面灵动岛、旧顶栏和移动菜单都支持四种背景；首帧 head 脚本与 constants/config 类型同步。素白不叠加旧色板，palette-controller 观察 data-backdrop 恢复旧风格已存色板，避免随机内联变量污染新主题。

**灵动岛二级导航（2026-12-07）**：`DynamicIsland.astro` 二级入口沿用导航配置，以紧凑的图标与名称横排呈现，取消独立灰框、图标方底与箭头；样式在 `dynamic-island-local.css`。每组共用一个 `[data-di-subnav-light]`，既有控制器代理 pointerover / focusin 定位，离开、切组、收起与视口变化时清理，监听随原 AbortController 释放。触屏不启用悬停，减少动态偏好关闭补间。

**悬浮工具坞提示（2026-12-07）**：`UnifiedDock.astro` 改为一个共用的 `#ud-shared-tooltip`，从现有按钮的 `aria-label` 读取文案，悬停与键盘聚焦时在按钮左侧连续移动并调整宽度，按钮图标始终保留。移动穿过按钮间隙有 120ms 缓冲，Escape / 窗口失焦 / 按钮隐藏 / 页面离开关闭提示；减少动态效果时停用补间。所有页内监听使用 AbortController，ResizeObserver 与 MutationObserver 随 abort 断开；全局只通过 `window.__unifiedDockBound` 注册一次 `swup:content:replaced`，页面替换前清理。搜索、主题与背景入口仍在导航工具面板，不重新加入浮坞。

**首页文件夹与阅读表面（2026-12-07）**：`HomeDataLayer.astro` 的内容索引现使用 `HomeCategoryFolders.astro`，原生 `details` 展开真实分类文章，封面复用 `CoverImage`。`utils/home-category-folders.ts` 按目录边界包含子分类、保留统一文章排序（对应 Node 测试 `home-category-folders.test.ts`）。四卡控制器忽略文件夹内的原生交互，旧分类剧场控制器与样式已移除。导航页 `projects.astro` 的脚本位于 Swup 容器内，使用 AbortController 和 ResizeObserver 清理页面绑定，分类共用移动底板；搜索、子标签和键盘操作沿用原功能。导航页搜索框旁增加「经典 / 卡片」风格切换，默认经典（原紧凑透明卡片与图标动效），卡片风格采用「搜索与风格切换 → 顶部横向分类 → 通栏卡片」，桌面分类可换行，手机分类可横滑；经典仍为左栏布局。`navigationStyle` 存于 localStorage，存储不可用时也能切换当前页面。风格仅由 `.nav-layout[data-nav-style]` 控制，不重建内容、不重置筛选；3 个 `navigationStyle*` 文案键在中文语言表与枚举同步维护。文章/列表/分类的背景强度通过 `ambient-backdrop.css` 的 `:has(#content-wrapper[data-no-sidebar])` 规则随切页更新，毛玻璃气泡仅在阅读页减弱，其他页面及深色模式不变。

**关于我 · 日常玻璃球（2026-12-10）**：`components/features/PixelDay.astro` 位于 `content/页面/about.mdx` 个人介绍之后，保持无下方面板的像素胶囊。进入时按设备本地时间反推时间轴（00:00–07:00 与 23:00 后使用睡眠画面，镜内显示真实时钟），可拖动/方向键推进或回看人物的一天；未操作时每 15 秒校时，手动拖动退出跟随，标题旁「此刻」恢复，切回可见页面时校时。`utils/pixel-day.ts` 的 getDayStory 根据绝对位置计算 19 段剧情、动作阶段、人物世界坐标和镜头坐标，人物中心始终与圆球中心一致；剧情包括起床、穿衣、早餐、开门、出门通勤、到公司、办公、咖啡、收包、下班通勤、回家、摸宠物、晚饭、休息、睡觉；通勤段每天随机：出门段在骑车／散步／共享电单车里抽一种，乘坐工具在地铁／公交里抽一种，回程再独立抽一次，`getDayStory` 按种子改写骑车、进站、乘车、下车、回家五个节拍的动作与背景（`pixel-day.ts` 的 `applyCommute`），公交日走 busStop／bus／busStopDusk／busDusk 四个背景，三项日常活动压缩在 0.36–0.60 以保留晚高峰通勤。进入页面时用随机种子生成稳定日程：35% 包含办公，其余为休闲日，白天安排三项不重复活动；同一次进入前后拖动不会重抽，连续进入尽量避免相同日程。新增电影、篮球、吉他、超市、商场和餐厅六类场景，由 `pixel-day-leisure.ts` 绘制各自鲜明配色和陈设，人物服装同步有三种配色。`pixel-day-motion.ts` 求解可达关节目标并保持骨长，前后手臂分层，手掌与车把、杯子、勺子、吉他、篮球、爆米花及购物篮接触。`pixel-day-world.ts` 绘制随旅程平移的房间、街道、站台、公交站、地铁车厢、公交车厢和办公室，每个场景按「远景—中景—前景」分层补足细节（街道是楼群／车流／人行道／前景车道四层，加店铺雨棚招牌、行道树、路灯、长椅、售货机与停放的单车；房间墙面用壁纸、挂画、搁板、吸顶灯铺满整段世界坐标，镜头往哪推都不会只剩白墙；站厅有地砖、盲道、导向牌、售票机；车厢有灯带、广告位、整排吊环、座椅乘客、报站屏，公交另加司机、刷卡机与立杆）；`pixel-day-actor.ts` 单独绘制关节步态、衣服、吃饭端杯、骑车踏板与车轮、站姿骑电单车的踏板／车轮／车把、地铁扶吊环与公交扶立杆、打字、开锁和摸宠物等动作。`pixel-day-renderer.ts` 仅对背景做 520ms 叠化，再绘制一次主角，避免转场出现双主角；反向拖动改变行走与骑行朝向，停下后步态衰减为站立。人物动作以双段关节求解和约 105ms 指数阻尼连续衔接，行走包含落脚/抬脚与重心变化，停下以 320ms 衰减收步。`pixel-day-pets.ts` 独立绘制布偶猫天心（奶白长毛、重点色脸耳、蓝眼与蓬松尾）和大金毛开心（金色长毛、垂耳与羽状尾）；getDayPets 控制出场、跟随、迎接、摸头与睡眠，猫/狗分别以 220/110ms 跟随，家中宠物不进入通勤场景。宠物与主角在背景叠化之后绘制，避免残影。控制器使用 definePageIsland，在后台/视口外暂停，减少动态偏好不自动播放动作，切页清理。47 个中文键同时提供屏幕阅读器动作描述，样式仍经 main.css 导入。`HomeMobile.astro` 在介绍对话框之后、统计之前复用紧凑版本 `id="home-pixel-day"`，仅移动首页可见，首页主介绍顶部留白收紧至 8svh，给小剧场、统计与底部导航留出空间；关于我保留默认版本。标题栏仅有「此刻」和声音按钮，不恢复下方面板。`pixel-day-audio.ts` 在用户点击开启后创建 Web Audio，合成场景旋律与短音效，场景切换淡化旧音；视口外、后台或 `fm:play-state` 显示站点歌曲正在播放时退让，退出关闭上下文与计时器。`pixel-day-effects.ts` 绘制挥手星光、宠物爱心、吉他音符、投篮彩纸及银幕流星；轻点镜头或滑块回车/空格触发，位移超过 8px 视为拖动，普通彩蛋 1600ms、投篮 2600ms（入网后再播提示音），播放期间阻止重叠触发，减少动态模式仅给静态反馈，离开场景清除彩蛋。控制器支持同页多个实例独立清理。测试：`node --experimental-strip-types src/utils/pixel-day.test.ts`。

**首页演出链路（2026-11-25 参考站移植）**：首页路由 `[...page].astro` 渲染 `HomeHero → HomeDataLayer → HeroDialogue → HomeBlinds → HomeMobile`；原 `HomeTicker` / `HomeDisplayLayer` 仍保留但不再渲染。视觉参数在 `homeConfig.hero.mosaic/photo/sticker/contact` 与 `homeBlinds`，动画工具在 `utils/home-hero-*` / `utils/home-blinds-*`，生命周期统一走 `utils/home-lifecycle.ts`（依赖新增的 `utils/swup-lifecycle.ts` 与 `types/swup.ts`）。其中 `hero.contact` 是首屏右下角那块手绘熔融字水印，由 `components/layout/HeroContact.astro` 渲染成上下两行自由文本（`platform` 小字行 / `handle` 大字行，标点须写进字符串，组件不补冒号），2026-11-26 已从「B站：jojo」改为站内 slogan；`HomeDataLayer` 里 `link.name === hero.contact.platform` 那处匹配是历史遗留（links 里 B 站叫 `Bilibili`，从来就没匹配上，一直 fallback 到第一个链接），改文案不影响它。顶部胶囊音乐面样式在 `styles/layout/navbar-dynamic-island.css`：音乐面与导航菜单必须互斥，`#navbar[data-di-face="music"]` 时导航 `position: absolute` 让位，否则歌名会和菜单文字叠在一起。左下角播放器 UI / 引擎 / 控制器 / 样式分别对应 `features/MusicPlayerWidget.astro`、`features/MusicManager.astro`、`utils/music-player-controller.ts`、`styles/features/music-player.css`，**替换组件时必须同时保留样式 import**（曾因漏掉导致播放器无样式）。

**手机首页 · 像素风景（2026-12-12）**。宽度不超过 768px 时由 `HomeMobile.astro` 渲染独立首屏。移动首页外层和顶部天空铺满可用宽度。`home-mobile.css` 中的对话框与「站长的一天」共用 `--hero-gutter: clamp(16px, 5vw, 22px)` 和 `--hero-width: 390px`，手机上每侧约留 5%，宽屏居中。`HomePixelSky.astro` 提供海雾渐隐（mist，默认）、头像星轨（orbit）和像素云边（clouds）。海雾使用透明渐变，云边按海湾内联 SVG 的坐标裁切，星轨单独环绕头像。右上角的风景按钮通过 `data-sky-style` 切换样式，用 `localStorage.homeMobileSky` 记住选择。预绘时和 `bindHomeLayer` 重新挂载时都从有效选项中恢复，存储不可用时允许当前页面切换，离开首页或切换至桌面后清理监听。手机昵称为 jojo 时由 `HomeMobile.astro` 内联绘制手写签名，其他昵称回退为配置文本。点签名触发纸飞机沿 SVG 路径飞行，减少动态时仅展示静态签名，离页清理。手机昵称下方从 `homeConfig.mobileGreetings` 的 54 组两行短句中随机选一组。`initGreeting` 在手机首页首次挂载和浏览器前进后退缓存恢复时抽选，`sessionStorage.homeMobileGreetingHistory` 记录本轮索引，全部读过才开启新一轮，避免跨轮连续重复。断点和动态偏好变化时保留当前组。禁用会话存储时回退到内存记录，桌面仍使用 `homeConfig.occupation` 和 `homeConfig.bio`。

风景的昼夜状态 `data-sky` 独立于样式和站点主题。与小屋菜单一样，按设备时间在 06:00 和 18:00 切换昼夜。`utils/home-mobile-avatar.ts` 每分钟和回到前台时重新校时，状态胶囊与上下班头像仍按 `homeConfig.workHours` 切换。米塔的像素对话框与「站长的一天」同宽，样式在 `styles/components/home-mobile.css`，桌面首屏独立。

**禁止在 `components/` 根目录平铺组件文件，必须放入对应功能域子目录。**
**注意：`src/pages/admin/`、`src/utils/admin/`、`src/components/album|daily/` 等 admin/废弃目录已删除，勿再创建自研后台（后台用 PagesCMS）。**

### 图片资源目录规范（2026-08 重组）

**`public/assets/images/`**（构建直出、不优化）：
| 目录 | 用途 |
|------|------|
| `covers/` | 文章随机封面池（62 张，`coverImageConfig.randomCoverImage` 从中随机取，文件名 1.webp 起编号） |
| `post-covers/` | **每篇文章的专属封面**（`pnpm cli cover` 生成，见下方「文章封面生成」）；与上面的随机池分开，避免被随机逻辑抽中 |
| `albums/` | 本地相册图片根目录；按英文 kebab-case 子目录分相册，`localFolder` 指向子目录，`pnpm compress-albums` 转 WebP |
| `home/main/`、`home/portrait/` | 首页套图（hero 数据图 / 竖版背景） |
| `emoji/` | 表情与小图标（openai-dark/light.png 等） |
| `icons/` | 组件图标（profile.png 等） |
| `notebooks/` | 笔记封面（编号 webp，2026-10-20 笔记功能下线后已无引用，保留未删） |
| `sponsors/` | 赞助二维码 |
| `loading/` | 页面加载图 |
| `moments-cover.jpg` | 说说页封面 |

**`src/assets/images/`**（需 Astro 优化的小图）：
- `avatars/` 首页头像池；`backgrounds/desktop|mobile/` 背景图池；`avatar.webp`/`avatar2.webp` 上/下班头像；`cover.avif` 封面兜底；`firefly.png` 导航 Logo

**硬性规则**：
- 目录英文小写 kebab-case 按功能分组；**禁止拼音/中文目录、顶层散放文件**
- 文件名英文小写+连字符，**禁止空格、括号、拼音**
- 转 webp 后删原始 png/jpg；新增图片必须进对应功能目录
- 移动/重命名图片必须同步改全部引用，grep 旧路径验证零残留

### 文章封面生成（2026-09-21）

`pnpm cli cover`（脚本 `scripts/生成封面/index.ts`，tsx 运行）批量给缺封面的文章生成「黑板粉笔手绘风」专属封面，并把 `image:` 写回 frontmatter。要点：

- **提示词**改自 tblog.mmzhiku.xyz 公开的「黑板封面」模板；风格集中在脚本顶部 `STYLE_TEMPLATE` 相关常量（`MASCOT` 是封面里的固定角色形象，换吉祥物改这里）
- **负向提示词里故意不含「文字」**：参考站原模板带了「文字」，会压制封面上的大标题，抄的时候必须删掉（脚本内已有注释标注）
- **provider**：`dashscope`（qwen-image，默认，走 `DASHSCOPE_API_KEY`，国内直连）/ `gemini`（Nano Banana，走 `GEMINI_API_KEY` + `HTTPS_PROXY`，Node 24 靠 `NODE_USE_ENV_PROXY=1` 让原生 fetch 认代理，cli.js 已自动设置）/ `mock`（不联网，生成纯色占位图，用于验证流水线）
- **文件名必须 ASCII**：脚本取相对路径的 ASCII 片段 + 8 位路径哈希（`makeOutName`）。中文标题会退化成 `cover-<hash>.webp`，这是为满足上文「禁止中文文件名」硬性规则；哈希跨平台稳定，重跑不会改名
- **安全**：`writeImageField` 只改 frontmatter 区间。仓库里有若干篇讲封面配置的教程，**正文示例里也含 `image:` 开头的行**，全文件正则替换会改坏正文（已用 `博客指南/博客使用指南.md` 实测验证：diff 必须恰好 1 行新增、0 删除）
- **`image` 字段**：`src/content.config.ts` 里是 `z.string()`，`processCoverImageSync` 原样返回，所以本地路径 `/assets/images/post-covers/x.webp` 与外部图床 URL 都可用
- 可反复中断续跑：已有 `image:` 的文章默认跳过，`--force` 才覆盖

---

## 3. 核心架构

公开首页由 HomeHero.astro 在原有生命周期直接挂载原版，不读取 jojostar:scene，不展示小屋入口。小屋暂存为站长后台桌面预览（769px 起）。admin.astro 的惰性模板承载 Homecoming.astro，AdminApp.svelte 仅在登录后显示「小屋预览」，点击才加载 homecoming.ts 与三维场景。关闭预览、退出登录或切至窄屏时回收资源，不修改访客偏好。移动端沿用 HomeMobile。

### 3.1 布局继承链

```
Layout.astro          ← HTML 骨架：<html>, <head>, <body>, 全局组件, 主题初始化
  └─ MainGridLayout.astro  ← 页面结构：Navbar, 侧栏网格, Footer, 看板娘
       └─ 页面组件          ← 具体内容：首页、文章、分类...
```

- `Layout.astro`：负责 `<head>`、主题初始化（内联 `<script is:inline>`）、全局组件挂载（PageLoader, MusicManager, FancyboxManager, SearchModal, SakuraEffect）
- `MainGridLayout.astro`：负责导航栏、侧栏网格系统、Footer、SpineModel、Live2DWidget
- 页面组件：继承 `MainGridLayout`，通过 `<slot>` 注入内容

- **站尾（Doodle Crew，2026-11-25）**：`Footer.astro` 只是壳，把 `footerConfig` 灌进
  `src/components/layout/DoodleCrewFooter.svelte`（`client:visible`）。内容改
  `src/config/footerConfig.ts`（巨型字 / 四列链接 / 角色 / 涂鸦 / 按钮），样式在
  `src/styles/components/doodle-crew-footer.css`，纯计算在 `doodle-crew-footer/engine.ts`。
  Footer 必须放在 `#main-grid` 与 `max-w-(--page-width)` **容器外**才是整屏宽（内容由 `.dcf`
  自己居中）；`data-site-footer` 是右侧目录面板的钳制参考线，别删。旧的
  `FooterConfig.html` 注入方式已下线，`socialLinks` 仍供灵动岛铭牌页使用。

- **桌面端灵动岛（2026-11-25 改为整套搬运参考站源码）**：`Layout.astro` 在 Swup 容器外挂
  `DynamicIsland.astro`，控制器 `dynamic-island-controller.ts` + 几何 `island-physics.ts` +
  宠物帧 `island-pet.ts` 全部与参考站保持一致；`dynamic-island.css` 是参考站原版，桌面端靠
  `body:has(.dynamic-island)` 隐藏旧 `#navbar` 三段。本站特有改动只放
  `dynamic-island-local.css`（背景 / 配色入口、目录卡片重做）与 `DynamicIsland.astro` 的
  接口适配块，别再往参考站源码里手搓面板。设置面板里的「背景」「配色」复用
  `setBackdropStyle()` / `applyPalette()`，与移动端菜单同步；根节点状态用
  `data-di-backdrop-current` 避免和按钮的 `data-di-backdrop` 撞选择器。

### 3.2 Swup 页面过渡

使用 `@swup/astro` 实现 SPA 式导航，5 个容器：
```
#banner-overlay-container, #banner-dim-container,
#swup-container, #left-sidebar-dynamic, #right-sidebar-dynamic
```

容器外的组件（FloatingDock, MobileDock, MusicManager, SearchModal）跨导航持久化。

**过渡动画（2026-10-29 v3）**：`#swup-container` 只带 `transition-swup-main` 一个类（由 `astro.config.mjs` 的 `animationClass: "transition-swup-"` 派生，**不要再手写 `transition-main` / `transition-swup-fade`**，那会让同一元素同时跑 transition 与 animation，双重淡入）。动画定义在 `src/styles/transitions/swup.css`：

- 离开：`html.is-leaving` → `page-leave-out` 180ms，淡出 + 上移 6px
- 进入：`html.is-rendering` → `page-enter-in` 280ms，淡入 + 下移 6px
- **fixed 页面必须退化**：`html.is-leaving:has(.home-page)` / `:has(.article-toc-panel)` 改用 `fade-out-only`（纯 opacity）。首页 hero 被 GSAP pin 住、文章页右侧大纲是 fixed，容器一旦有非 none 的 transform 就会改以容器为 containing block，瞬间跳位或飞出屏幕——这就是 v2 把位移全禁掉的原因，v3 用 `:has()` 只退化这两类页面。
- `#content-wrapper` 也带 `.onload-animation`，但 CSS 里单独 `animation: none`：整块内容上浮 0.75rem 会让页面「跳」一下，位移交给容器，子卡片才有错峰（`.onload-animation:nth-child(n)` 50~250ms）。

### 3.3 主题系统

- 三种模式：light / dark / system
- OKLCH 色彩空间 + CSS 自定义属性
- 令牌定义在 `src/styles/tokens/colors.css`（`:root` 浅色 + `:root.dark` 深色）
- Hue 可配置（`siteConfig.themeColor.hue`），映射到 oklch 的 H 参数
- 切换主题时使用 View Transition API 保护动画

### 3.4 页面加密（已移除，2026-09-16）

`/bills/`、`/笔记本/`（列表+详情）、`/schedules/` 曾在构建时用 PBKDF2(250k)+AES-256-GCM 把敏感 HTML 加密成密文内联（EncryptGate / PasswordGate 毛玻璃密码门，密钥来自 `GATE_PASSWORD`）。**该功能已按站长要求彻底移除**：三个页面恢复明文直出，sitemap、pagefind 站内搜索、归档时间线（`content-utils.ts#getArchiveList`）与侧栏（`widget/RecentItems.astro`、`widget/LifeStats.astro`）重新收录/展示笔记本。如需恢复，见 git 历史中的 `src/components/security/`、`src/utils/encrypt-gate.ts`、`src/config/securityConfig.ts`、`src/styles/pages/encrypt-gate.css`，以及 changelog `2026-08-30-encrypt-gate.md`。

### 3.5 Content Collections

11 个集合定义在 `src/content.config.ts`，使用 Zod schema 校验：

| 集合 | 用途 |
|------|------|
| posts | 博客文章 |
| spec | 特殊页面（about, friends, guestbook, privacy, user-agreement） |
| moments | 说说/动态 |
| bangumi | 番组/书籍/音乐/游戏追踪 |
| places | 生活记录（足迹） |
| album | 相册（2026-08 全量图床化：统一 `imgbedFolder: "blog/album/<相册名>"` 动态加载，photos 静态列表已废弃） |
| daohang | 导航链接 |
| ziyuan | 资源/公告 |
| friends | 友链（added 添加日期 + group 分组 friend\|other，2026-08 区块化改版：新朋友/我的朋友们/更多伙伴） |
| tombstones | 友链墓碑（title/avatar/note，2026-08 新增，纪念下线友链） |
| changelog | 更新日志 |
| interview | 面经（**独立板块 /interview/**，不参与文章列表/归档/RSS；目录即分类 `<大类>/<子分类>/`） |

> 友链页支撑系统（2026-08）：`.github/workflows/friend-status.yml`（每天 5:17 检测友链延迟 → public/friends-status.json，四档 fast/ok/slow/down）与 `friend-screenshots.yml`（每周日 3:23 全量补漏 + push main 变更 `src/content/friends/**` 时自动触发，Playwright 截图 → public/assets/friends-shots/{contentId}.webp，伪装真实浏览器 + load 后等字体就绪、网络空闲（6s 超时兜底）与 2s 缓冲，失败 3 次尝试）。前端 fetch 状态 JSON 注入徽标，无 JSON/无截图时优雅降级（卡片退化为纯头像卡）。改 friends 集合结构时注意同步这两个脚本（正则读 frontmatter）。**截图文件名必须是全小写**（Astro glob loader 的 entry id 为全小写 slug，脚本已按 `md 文件名.toLowerCase()` 输出；含大写的 webp 在 Windows dev 误判存在导致 404，线上 Linux 则直接退化）。

> **友链卡片改版（2026-09-30）**：卡片换成「圆角头像（44px 圆角方块）+ 名字」一行（`src/components/features/FriendCard.astro` + `src/styles/components/friend-card.css`），**去掉了**卡片的截图背景 / 描述 / 域名 / 状态徽标与卡片外框（悬浮只留极淡底色 + 名字染主题色）；整页宽度从 932px 放宽到**视口 4/5**（`src/styles/features/no-sidebar-pages.css` 的 friends 段）。
> - ⚠️ **悬浮时的站点截图预览（`#friend-preview`）是保留功能**，站长明确要它：靠卡片上的 `data-screenshot` 触发，`friend-preview.css` 与 `friends.astro` 里的预览脚本都没动（白边 2px 也保持原样）。只删了卡片自己的截图背景层。
> - ⚠️ **朋友圈抓取点必须保留**：`.friend-card` 的 `data-title` / `data-siteurl` 与 `.friend-card-avatar__img` 的 `data-src` —— 解析器（`hexo-circle-of-friends` 的 `css_rules.yaml`）就靠它们，2026-08 曾因改 class 停更 6 天。

> ⚠️ **朋友圈数据链路（当前未启用）**：友链朋友圈页（`/circle/`）读 `src/config/circleConfig.ts#dataUrl`，**现在是空字符串 = 未启用**，页面显示「暂无数据」，不会请求任何外部地址。要启用就自己跑一份 `hexo-circle-of-friends`（Simple Mode 生成 `data.json`，扔到任一可公开访问的地址），再把 `dataUrl` 填上；`dataUrl` 指向谁的服务器由站长自己决定，**不要再借用别人的域名**。启用后：该程序的 firefly 主题解析器**依赖本博客友链页卡片结构**（`css_rules.yaml`）：名字=[`.friend-card`]`data-title`、链接=[`.friend-card`]`data-siteurl`、头像=[`.friend-card-avatar__img`]`data-src`，凡是改友链卡片 HTML / friends 集合字段 / 友链 Card 组件结构，必须同步检查解析器选择器，否则朋友圈会静默停更（2026-08 因把 class 改成 data 属性停更过 6 天）。

> **分类系统（2026-08-20 文件夹即分类）**：`posts` 的 `category` 已从 `src/content.config.ts` 的 Zod schema 移除，分类 100% 由 `src/utils/category-tree.ts#getCategoryFromId(entry.id)` 的文件夹路径推导（`编程学习/Java学习` → `CategoryNode{fullPath, count, directCount, children}`），URL 分段编码 `src/utils/url-utils.ts#getCategoryUrl` + 路由 `src/pages/categories/[...category].astro`（catch-all，子树聚合 `startsWith(parent+"/")`），卡片 `src/components/widget/CategoryFolders.astro` 递归树（有子展开看子树/无子整卡跳转，已删右侧跳转按钮），`.pages.yml` 已删 `category` 字段，`scripts/新建文章/index.js` 不再写 `category`，Obsidian 插件 `plug-in/Obsidian/obsidian-category-autofill` 已废弃写入（`logic.ts#getTargetCategory` 恒返回 null，模板移除 `category`）。**禁止再写 `frontmatter.category`，分类只靠建文件夹**。

> **导航站分类（2026-09-21 文件夹即分类）**：`daohang` 同样移除了 `category`（schema 与 `.pages.yml` 都已删），改为按 `src/content/导航/<分类>/xxx.md` 的**文件夹**归类，分类名 = 文件夹名。读取逻辑在 `src/pages/projects.astro`：`getFolderCategory(entry.id)` 取目录段，`getCategoryMeta()` 查 `CATEGORY_META` 表得到显示名/排序/图标/标语。**Astro 生成 entry id 时会把大写转小写、空格转连字符**（文件夹 `AI 工具` → id `ai-工具`），所以查表统一走 `normalizeCatKey`（小写 + 空格转连字符）归一化——新增分类时在 `CATEGORY_META` 里按正常写法（`"AI 工具": {...}`）补一条即可，未登记的文件夹会原样显示并排在末尾。**导航条目字段为 `name` / `url` / `icon` / `description`，外加可选的 `tags`**（2026-09-30 为导航页标题行的子标签加回；`color`/`featured`/`order`/`image` 仍是删除状态，分类内按 `name` 拼音排序）。**`icon` 只有两种合法写法**：Iconify 名（`simple-icons:github`、`material-symbols:map`，前缀必须落在 `astro.config.mjs:87` 的 `icon({ include })` 名单内）或 `https://` 绝对地址；**不要写 `/favicon/xxx.png` 这类本地相对路径**——`projects.astro:621` 的正则虽写了「`/` 开头当图片」，实测该值会掉进 `<Icon>` 分支、因不含冒号被归到 `local` 图标集，`pnpm build` 直接抛 `Unable to load the "local" icon set!`（2026-11-25 填充导航数据时踩到，已用 `https://jojocode.cn/favicon/...` 绕过）。

### 3.6 文章排序规则（2026-09-21 统一）

排序优先级：**置顶 → `published` 降序 → 同日期内按目录（文件夹路径）分组 → 组内 `order` 降序**。

- **规则集中在 `src/utils/content-utils.ts`**：`comparePostsByOrderAndDate`（含置顶判断，供纯文章列表用）、`compareInSameDate`（同日期内的目录分组 + `order` 比较，供混排/已分组列表用）。三个消费点统一调用，**禁止在调用处另写排序**：`content-utils.ts#getRawSortedPosts`（→ 文章列表页 `/posts/`、RSS、上一篇/下一篇）、`src/pages/categories/[...category].astro`（分类页）、`src/components/widget/PostDirectoryList.astro`（左侧全站文章目录）。
- `order` **与日期同向（数字越大越靠前）**：这样跨日期分组的系列序号能连续递减、不跳号（68→51 接 50→42 接 41→27）。系列笔记（Python 学习笔记、LangChain 学习笔记等）的 `order` 就是学习序号，无需为"越新越大"做额外换算。
- `order` 只在**同一天发布**时才参与：日期不同就完全按日期倒序，`order` 不生效。`order` **未写（`undefined`）表示排在该目录最后**（不要再给它设 Zod `default(0)`，否则未写的文章会插到有编号的文章前面，表现为「order 又没生效」）。`.pages.yml` 的字段描述需与此同步。
- 组间按目录名排序而非「组内极值 order」——后者不满足传递性，排序结果会依赖比较顺序，**改动此处务必保持比较函数传递**。
- 首页「最新更新」（`home-guide-grid.js`，只取前 4 篇）与侧栏「最近更新」（`widget/RecentItems.astro`）不参与此规则，按日期取最新即可。
- **侧栏小组件默认无阴影（2026-09-21 起）**：`.profile-card`、`.weather-widget`、`.douyin-hot-widget`、`.profile-widget-card` 以及所有走 `WidgetLayout`（`src/components/common/WidgetLayout.astro` 内的 `widget-layout` 选择器）的小组件，静态 `box-shadow: none`，只在 `:hover` 才浮起（`0 0 20px 4px`）。这五处是同一套视觉语言，**改一处必须同步其余**，否则侧栏会出现有的带阴影、有的干净。
- **侧栏宽度全局默认 280px**，定义在四处且必须保持同步：`src/utils/responsive-utils.ts`（`17.5rem` 列宽 + `md:max-w-70`）、`src/utils/grid-layout-utils.ts`、`src/utils/swup-lifecycle-controller.ts`、`src/pages/guestbook.astro`（移除 grid 类的清单）。**改这几个值等于全站每页侧栏一起变宽、中间内容被挤窄**——2026-09-21 曾误改全局导致所有页面布局变化。只想让某类页面变宽时写**页面级覆盖**：`src/styles/pages/article-list.css` 顶部用 `#main-grid:has(.article-list-page--compact)` 只给**文章列表页**侧栏 320px。注意选择器必须用列表页独有的 `--compact` 修饰类——分类页同样带 `.article-list-page`，用它会让分类页一起变宽（2026-09-22 修过一次）。
- **左侧「全部文章」目录（`PostDirectoryList.astro`）每行不显示日期**，只留标题；标题过长会被省略号截断，侧栏宽度直接决定可读性。目录行的垂直排序仍用 `publishedAt` + `order`，与显示无关。

### 3.7 文章列表卡片布局与浏览量（2026-09-21）

`ArticleVirtualList.svelte` 的**网格视图**（`.article-list-card`，封面在上、多列排布）与**列表视图**（`.article-list-row-pinned`）卡片，元数据一律用**两行固定布局**：第一行 = 分类 + 浏览量（靠该行最右），第二行 = 日期、字数（列表视图另有标签）。

- **两种视图的 meta 都必须保持 `flex-direction: column` + 两个 `__meta-row`**（样式在 `src/styles/pages/article-list.css`：`.article-list-card__meta`、`.article-list-pinned-item__meta`）。不要改回单行 `flex-wrap`——分类名长度随机，单行会随机折行，同屏卡片高度就会参差（2026-09-21 站长反馈的问题）。
- **浏览量**走 Waline 轻量入口 `@waline/client/pageview`（不加载完整评论客户端）：卡片里每个 `.article-views > .waline-pageview-count` 带 `data-path="/posts/<entry.id>"`（格式必须与 `src/pages/posts/[...slug].astro` 的 `data-path` 一致，否则命不中同一份计数）；`pageviewCount()` 自动收集页面上所有该选择器元素**一次性批量查询**。`update: false` 是关键——列表页只读浏览量，不能把列表页访问记成文章浏览。脚本挂在组件 `onMount` 与 `swup:content:replaced`（视图切换/分页后重建 DOM 需重跑）。无评论服务、无 `PUBLIC_WALINE_SERVER` 或请求失败时，`.article-views:has(.waline-pageview-count:empty)` 让整块隐藏不占位。

### 3.8 侧栏小组件按页面类型显示（2026-09-22 新增）

侧栏小组件支持精确的页面级显隐，写在 `src/config/sidebarConfig.ts` 每个组件条目上：

```ts
{ type: "postDirectory", enable: true, position: "sticky",
  showOnPages: ["post", "posts-list"] },  // 白名单：只在这些页面显示
{ type: "weather", enable: true, position: "top",
  hideOnPages: ["posts-list"] },          // 黑名单：这些页面不显示
```

- **页面类型（25 个）** 由 `src/utils/page-type.ts#getSidebarPageType(pathname)` 判定：`home` `posts-list` `post` `categories-list` `category` `archive` `moments` `projects` `friends` `about` `guestbook` `circle` `places` `album-list` `album` `books` `movies-games` `bangumi` `search` `changelog` `sponsor` `other`。
- **两个字段互斥**，同时配以 `showOnPages` 为准；都不写则回落到旧的 `showOnPostPage` / `showOnNonPostPage`。
- **为什么必须"服务端渲染全部 + 运行期切 class"**：侧栏渲染在 Swup 容器之外（`#left-sidebar-wrapper` / `#right-sidebar-static`），客户端导航时不重新渲染。实现链路：`SideBar.astro` 输出 `data-show-pages` / `data-hide-pages` 并按当前页给出初始 `hidden`（防闪烁）→ `src/utils/sidebar-utils.ts#updateSidebarComponentsVisibility` 在首屏与 `swup:content:replaced` / `page:view` 后重算。**不要改成构建期过滤**——那样导航后侧栏不会更新。
- **`/posts/` 列表页与 `/posts/<slug>/` 详情页是不同类型**：`isCurrentPagePost()`（`grid-layout-utils.ts`）已修正为严格匹配详情页（旧实现 `includes("/posts/")` 会把列表页误判成文章页）。所以 `showOnPostPage: false` 的组件现在**在文章列表页会显示**（原先被误隐藏）。
- **无侧栏页面（2026-09-22）**：文章列表 / **分类详情（2026-10-26 加入）** / 导航站 / 归档 / 说说 / 留言板 / 更新日志 / 友链这几个页面**整栏隐藏左右侧栏**、内容区放宽到约原中间列宽的 4/3（`src/styles/features/no-sidebar-pages.css`）。标记由 `MainGridLayout.astro` 按页面类型写到 `#content-wrapper[data-no-sidebar]`——该元素在 Swup 容器内、导航时随内容替换，所以**纯 CSS `:has()` 就能跟随切换，不需要 JS**（用 JS 会有一帧闪烁）。增删页面改 `NO_SIDEBAR_PAGE_TYPES` 数组；调宽度改 CSS 里的系数（现多为逐页一条 `max-width`，分类详情与 `/posts/` 都取 932px）。⚠️ 只加进数组不给 CSS 宽度规则 → 侧栏没了但内容不是预期宽度，两处要一起改。

### 3.9 文章朗读（TTS，2026-09-15 新增）

文章页提取正文（自动跳过代码块/表格/公式）→ `POST PUBLIC_TTS_SERVER/tts` 流式合成 mp3 → `<audio>` 播放（倍速 0.8x~2x + 7 种音色，选择记忆），服务不可用时降级浏览器 Web Speech 系统语音。服务端代码与部署见 `docs/deploy-edge-tts.md`（`scripts/TTS服务/`，CORS 白名单含 jojocode.cn 与本地 4321）；开关在 `src/config/ttsConfig.ts`。

### 3.10 面经板块（interview，2026-10-29 新增）

与「文章」并列的**第二个内容板块**，路由前缀 `/interview/`，内容存在 `src/content/面经/`，集合键 `interview`。**不参与**文章列表、分类页、归档、RSS —— 想引用面经数据一律 `getCollection("interview")`，别往 posts 里塞。

- **目录即分类，两级**：`面经/<大类>/<子分类>/<题号-标题>.md`。首页优先展示八股文、算法题、数据库题、面试总结，其他大类按目录追加。点分类列题，点题打开居中的圆角对话框。手机端四周留白，长内容在框内滚动。练习组件为 `PracticeDesk.svelte`，从正文「快速背诵」段提取答案；算法、数据库的 description 写题面。进度与待复习记录使用浏览器本地存储。
- **路由只有两个文件**：`src/pages/interview/index.astro`（分类与练习入口）与 `src/pages/interview/[...path].astro`（catch-all，按路径段数分发：2 段=题目列表、3 段=题目详情）。**不要**改成 `[major]/[sub]/index.astro` 那种双层动态目录——会和 `[major]` 争抢路由。
- **视图组件**：`src/components/pages/interview/PracticeDesk.svelte`（首页刷题台）、`InterviewList.astro`（列表）、`InterviewArticle.astro`（详情，含面包屑/题号/字数/上下题）。`interview.css` 统一由 `src/styles/main.css` 导入（类名 `iv-` 前缀），页面/组件内不要再单独 import，否则 Swup 导航后样式会重复注入。
- **分类树逻辑**：`src/utils/interview-tree.ts` 的 `getInterviewTree()` / `getInterviewItems()`，排序用**题号自然序**（`localeCompare(..., { numeric: true })`，避免 10 排在 2 前面）。URL **不做 encodeURIComponent**，与 posts 一致直出中文（dist 目录本身就是中文名）。
- **`.gitignore` 必须放行**：`src/content/*/` 默认忽略所有内容目录，新增内容目录要在 `.gitignore` 补 `!src/content/面经/`，否则文件不进仓库、线上构建不到。
- **入口在「文章」下拉**（2026-10-29 晚定稿）：面经归入「文章」这一类，下拉顺序为 **文章列表 → 图谱 → 面经 → 归档**。此前短暂挂在 `/categories/` 页顶部的浮层卡片（`.iv-hub--overlay`）已撤掉（浮层与 `.iv-hub*` 样式一并从 `interview.css` 删除），因为导航里已有直达项，两处入口会重复 —— **别再往分类页加浮层入口**。
- **导航结构**（2026-10-29 定稿）：`首页 → 导航 → 文章（文章列表 / 图谱 / 面经 / 归档）→ 动态 → 记录 → 关于`。其中「图谱」即 `/categories/` 的四层知识图谱，**不要改回「分类」这个名字** —— 会与 `/categories/<分类>/` 分类详情页同名混淆；独立「分类」按钮与动态分类下拉均已不使用。`MobileMenuSheet.astro` 是**硬编码的移动端菜单**，改导航必须两边同步改，否则手机和桌面不一致。
- 详情页复用 `MainGridLayout` + `Markdown.astro`，因此 mermaid / callout / 代码高亮等与文章页一致；右侧目录面板的「累计记录 X 字」目前只统计 posts（面经为 0），属已知限制。

---

### 3.11 手记（2026-12-11）

`/notes/`（`src/pages/notes.astro`）为手记专属列表，仍复用 `posts` 集合与 `/posts/手记/.../` 正文路由。内容放在 `src/content/文章/手记/`，可继续按近况、游记等子目录细分，禁止添加 `category` frontmatter。`utils/handnotes.ts#selectHandnotes` 严格匹配 `手记/` 目录边界，排除草稿，保留文章统一排序（置顶优先），不收录说说。列表头部显示排序第一篇与纯文本摘要，其余按年份分组；无已发布内容时显示空状态。手记仍进入文章列表、归档、搜索及 RSS。

手记入口位于「动态」下拉，与「日记」并列；桌面导航配置和手机独立菜单同步维护；页面类型为 `handnotes`，列入无侧栏页面，桌面宽度 932px。样式 `styles/pages/handnotes.css` 经 `main.css` 导入，8 个界面文案键同步维护在 i18n 枚举与中文表中。列表纯服务端输出，不增加交互监听。后台沿用「文章 → 新建」，分类填写 `手记` 或 `手记/近况`，详见 `docs/write-handnotes.md`。未新增集合或 schema 字段，PagesCMS 配置无需变更。

## 4. 样式规范

### 4.1 入口文件

`src/styles/main.css` 是**全局/共享样式**的唯一合法入口（只服务某一页或某几个组件的样式不走这里，见 §4.3），结构：

```css
@import 'tailwindcss';        /* Tailwind v4 核心 */
@plugin '@tailwindcss/typography';
@custom-variant dark (&:where(.dark, .dark *));

/* 设计令牌 */
@import './tokens/colors.css';
@import './tokens/breakpoints.css';
@import './tokens/animation.css';
@import './tokens/z-index.css';

/* 基础 */
@import './base/reset.css';
@import './base/utilities.css';

/* 组件 → 功能 → 布局 → 过渡 → 第三方 */
```

### 4.2 硬性规则

- **禁止**在组件外新建独立 CSS 文件；**全局/共享**样式必须通过 `main.css` 导入，**页面/组件专属**样式由使用它的组件/页面前言 `import "../../styles/xxx.css";`（见 §4.3）
- **禁止**使用 Stylus（已迁移完毕），统一用纯 CSS
- **禁止**新建 `!important`（现有 465 处是历史遗留，新代码不得增加）
- **禁止**使用 `#000`/`#fff` 硬编码颜色，必须用 `var(--*)` 令牌
- 暗色模式选择器统一使用 `:root.dark`（不要用 `.dark`、`html.dark`、`@media (prefers-color-scheme)`）
- `@apply` 仅在无法用 Tailwind class 实现时使用（如 CSS 伪元素）

### 4.3 页面/组件专属样式：由组件自己 import（2026-10-05 起）

原来 `src/styles/**` 全部被 `main.css` 全局导入，等于**每一页都背所有页面的 CSS**。实测改成「谁用谁 import」后：
首页 CSS 510→363KB、/projects/ 520→327KB、文章页 914→759KB（详见 changelog v1.59.0）。

**做法**：只服务某一页或某几个组件的样式文件，从 `main.css` 里删掉 `@import`，改由使用它的
组件/页面前言 `import "../../styles/pages/xxx.css";`（Astro/Vite 会自动把它并进「渲染了该组件的页面」的
CSS 包，别处不再加载；同一文件多处 import 只算一次）。

已按此规则搬走的 16 个：`pages/{moments-filter,categories,article-list,notebooks,music-visualizer}.css`、
`features/{movies-games,article-toc-panel}.css`、`components/{home-hero,home-hero-dialogue,home-section,home-ticker,
home-data-layer,post-hero,about-changelog,guestbook-chat}.css`
（`home-display-layer` / `home-portfolio-shutter` 已随组件于 2026-10-20 删除，不在其中）。

坑与套路：
- ⚠️ **插 import 要躲开多行 import**：`import {` 这种开头行后面插样式 import 会把语句切断（本次踩到
  `ChangelogGraph.astro` / `GuestbookChatComposer.svelte`）——插在最后一个**完整** import 语句之后。
- ⚠️ **同一份样式别在嵌套组件里重复 import**：挂在最外层入口组件上即可。嵌套组件各 import 一次会被
  Vite 打成两个 chunk、页面重复加载两遍（2026-10-05 在 `guestbook-chat.css` 上踩到：文章页白背 37.6KB，
  已把内层 `GuestbookChatComposer/Message.svelte` 的 import 删掉，只留 `GuestbookChat` / `MomentCommentChat` /
  `NotebookCommentModal` 三个入口）。独立留言页由 `src/pages/life/guestbook.astro` 导入；`GuestbookChat.svelte` 内部不再重复导入。
- 判断某文件该不该搬：取它最常用的类名，全仓搜消费方；消费方只有一页/一类组件就搬。
- 验证两招：① **静态覆盖校验**——页面 HTML 里出现某类名（先剥掉 `<script>`，否则 JS 字符串会误报），
  它加载的外链 CSS **加内联 `<style>`**（Astro 会把部分组件样式内联进 HTML）里必须能找到该选择器；
  ② **浏览器指纹**——对每个被动页面抓一组 `getComputedStyle` 值，改前改后逐项比对
  （vw 驱动的值会随视口宽度变，比对前先看 `window.innerWidth`）。
- ⚠️ **搬迁后必须覆盖「所有用到这些类名的页面」再验证**：只挑一个探针类名抽查会漏（2026-10-05 踩到：
  `notebooks.css` 只挂到 `[...slug].astro`，**列表页 `index.astro` 被漏掉**，页面 48 个类名没规则、样式全丢，
  站长先发现了）。可靠做法：按「样式表签名」把 `dist` 页面分组，逐组拿「页面用到的类名 ∩ 该文件类名」去比对
  「页面 CSS 里有没有对应规则」，缺规则的占比超阈值就报出来。
- 仍留在 `main.css` 的：`tokens/`、`base/`、`layout/`、`features/` 里全局生效的（内容/markdown/toc/滚动条）、
  `vendor/`、以及跨页复用的 `components/`（navbar/sidebar/post-list/mobile-dock…）。

### 4.3 颜色令牌速查

| 令牌 | 用途 |
|------|------|
| `--page-bg` | 页面背景 |
| `--card-bg` | 卡片背景 |
| `--deep-text` | 主要文字 |
| `--content-meta` | 次要文字 |
| `--primary` | 主题色 |
| `--btn-regular-bg` | 按钮背景 |
| `--btn-content` | 按钮文字 |
| `--line-divider` | 分割线 |
| `--float-panel-bg` | 浮动面板背景 |
| `--border` | 边框色 |
| `--intro-surface-bg` | 文章开头信息面板底色 |
| `--ambient-warm` / `--ambient-mint` / `--ambient-violet` | 页面环境光（仅 warm 主题使用，见下） |

> **亮色主题有两套，用 `<html data-backdrop>` 切换（2026-11-24 起）**
> `classic` = 原来的纯白 + 零色度灰阶（`tokens/colors.css` 的 `:root`）；
> `warm` = 暖纸奶油米白 + 三团淡柔光 + 深褐黑字（同文件的 `:root[data-backdrop="warm"]:not(.dark)`）。
> 默认值 `siteConfig.themeColor.backdrop`，访问者选择存 `localStorage.backdropStyle`；
> 手机上从像素小屋窗景下方的调色板按钮切换背景，按钮显示当前风格。桌面入口在导航工具面板。
>
> - ⚠️ **暗色两套共用 `:root.dark`**，切 warm 在暗色下没有变化 —— 站长明确要求暗色保持纯黑。
> - ⚠️ warm 块必须带 `:not(.dark)`：`:root.dark` 与它的特异性都是 `0,2,0`，否则暗色会被覆盖。
> - ⚠️ **新增颜色令牌两套都要给**，漏一套时切到 classic 那个变量会落空。
> - ⚠️ 不要再写 `oklch(x 0 0)` 这种零色度灰进 warm 块：纯中性灰压在米色底上会因同时对比读作「冷灰」。
> - 环境光在 `styles/base/ambient-backdrop.css`，生成条件全写在一条选择器里
>   （`data-backdrop="warm"` + `:not(.dark)` + 非首页）；**调光晕只改那三个 `--ambient-*`
>   变量的透明度/色相**，别去改梯度本身。`--page-bg` 的 chroma 不要超过 `0.02`，过线变脏黄。
> - 首帧不闪靠两步：`<html>` 的默认值由 Astro 服务端渲染，`Layout.astro` 的 head 内联脚本
>   再按 localStorage 覆盖，都在首次绘制前完成。

---

## 5. 组件开发规范

### 5.1 文件命名

- Astro 组件：PascalCase（`HomeHero.astro`）
- Svelte 组件：PascalCase（`SearchModal.svelte`）
- 工具函数：kebab-case（`scroll-handler.ts`）
- 样式文件：kebab-case（`home-hero.css`）
- 配置文件：camelCase（`siteConfig.ts`）

### 5.2 Astro vs Svelte 选择

| 场景 | 选择 |
|------|------|
| 纯静态 HTML + 服务端数据 | Astro |
| 简单交互（折叠、切换） | Astro + `<script>` |
| 复杂状态管理、响应式更新 | Svelte (`client:load` 或 `client:visible`) |

### 5.3 Hydration 指令

| 指令 | 用途 | 注意 |
|------|------|------|
| `client:load` | 立即水合 | 仅用于首屏必须交互的组件（如 SearchModal） |
| `client:visible` | 进入视口时水合 | 推荐用于非首屏组件 |
| `client:idle` | 浏览器空闲时水合 | 低优先级组件 |
| `client:only="svelte"` | 跳过 SSR | 需要浏览器 API 的组件 |

**Swup 容器内（`#swup-container`）的组件避免 `client:load`，因为每次导航都会重新挂载。**

### 5.4 Svelte 5 编码规范（避免编译器警告）

**可交互元素（a11y）**：
- 可点击元素优先用 `<button>` / `<a>`；必须用 `<div>` 时，加 `role="button"` + `tabindex="0"` + `onkeydown`（Enter/Space 触发相同处理）
- 无文本内容的按钮/链接必须加 `aria-label`
- slider 类元素：`role="slider"` + `tabindex="0"` + `aria-valuenow`
- `mouseover`/`mouseenter` 需配 `focus`/`focusin` 键盘事件
- 确因设计需要忽略检查时，用行注释说明原因：
  ```svelte
  <!-- svelte-ignore a11y_click_events_have_key_events a11y_no_static_element_interactions -->
  ```

**runes（Svelte 5 响应式）**：
- 所有响应式变量必须用 `$state(...)` 声明（包括 DOM ref：`let el = $state<HTMLDivElement>()`），禁止裸 `let` + 后续赋值
- 派生值用 `$derived(...)`，副作用用 `$effect(...)`

**模板**：
- 非 void 标签禁止自闭合：`<div></div>`（不要 `<div />`），`<span></span>` 同理

**样式**：
- 不用到的 CSS 选择器及时删除（`<style>` 内未引用选择器会警告）

**验证**：修改 Svelte 组件后跑 `pnpm build` 或 dev，确认无 `vite-plugin-svelte` 警告输出。

### 5.5 页面大标题（PageTitle，"签写"入场动效）

`src/components/common/PageTitle.astro` + `src/styles/components/page-title.css`（动效复刻自参考博客 MMZMING）。用在需要页面大标题的页面 —— 2026-09-29 起**绝大多数列表页 / 独立页都换成了它**（about / projects / music / archive / categories / changelog / apps / sponsor / places / album / friends / notebooks / books / movies-games / bangumi / moments / bills / schedules / circle）；**沉浸式留言板**与详情页（文章 / 书籍 / 相册 / 笔记 / 追番详情）、404 / rss / search / debug-urls 不挂。

```astro
<PageTitle title="网站导航" eyebrow="Collections" description="一句话介绍" variant="stacked" />
```

- ⚠️ **是「原地替换」不是「新增」**：页面里原本若有「图标 + 大标题 + 描述」那一块（归档、分类标签、书架那种），要把**那一块换成** PageTitle；直接往内容区上方再叠一个会出现**一页两个标题**（站长抓过一次）。只有原本就没有可见标题的页面，才在内容顶部新增。
- ⚠️ **Svelte 组件里用不了它**：Svelte 组件无法嵌 Astro 组件；沉浸式留言板选择不显示可见大标题，只在页面保留 `sr-only` 标题。

- 标题用 **SVG `<text>` 双层绘制**：描边层跑 `stroke-dashoffset` 做「写字」动效（1.9s），实心层 0.95s 后淡入；`eyebrow`（英文小字）与 `description`（带弯引号，伪元素生成）都是 0.7~0.9s 的淡入上移。**纯 CSS @keyframes、挂载即播**，不用 GSAP / IntersectionObserver（Swup 换页重建 DOM 会重播）。
- **DOM 里标题文字会出现 3 次**（隐藏 measure + 描边层 + 实心层，另有 sr-only），抓正文/写测试选择器时注意去重（参考项目线上就被抓重过）。
- `prefers-reduced-motion` 下自动降级为实心标题、关掉全部入场动画。
- `#content-wrapper:has(.page-title)` 会自动补顶部留白（`--page-title-top-gap`），不需要在页面里额外加。

### 5.6 文章页信息面板组与文章目录（2026-09-28，复刻自参考博客）

**信息面板组** —— `src/pages/posts/[...slug].astro` 的 Layer 2 + `post-hero.css` 的「信息面板组」一节：标题下方一张浅灰卡 `post-intro-card`，内含三个用**原生 `<details>`** 折叠的面板：① 过期提示（服务端只输出骨架，客户端按当前日期算天数，超 `siteConfig.outdatedThreshold` 才显示；隐藏时用 `+` 选择器把分隔线一起收起）② AI 摘要（内容即 frontmatter 的 `description`——参考站也没真的调 AI，模型名是写死的）③ 封面图。底板色是新变量 `--intro-surface-bg`（项目的 `--card-bg` 是 transparent，别复用）。

**文章目录（右侧栏）**：

- 四件套：骨架 `src/components/widget/SidebarTOC.astro`、标题采集 `src/utils/article-toc-tree.ts`、控制器 `src/utils/article-toc.ts`、样式 `src/styles/features/article-toc-panel.css`。
- 树由**客户端**扫描 `#post-container .markdown-content` 里的 h1–h3 生成（**不用** Astro 传下来的 `headings` prop），根节点显示 `.post-hero__title`。层级归一化规则：最浅层级视为一级，父节点 = 前面最近的更浅标题。
- 几何与配色**逐值照搬参考实现**（要改样式先对照上游，别自由发挥）：灰底卡片 `#dedede` / `#161616`（圆角 0.75rem、`max-height: min(40rem, calc(100vh - 10rem))`）、工具栏 `0.5rem 0.75rem`、工具按钮 1.7rem、节点字号 0.82rem、行 `0.28rem 0.5rem` + 每级 0.95rem 缩进、圆点 0.55/0.45/0.38rem、进度 0.78rem。
- 连接线是 **SVG**（`data-toc-lines`）：只为「根→活动节点」「根→悬停节点」两条链创建 path；折叠动画期间用 `startLineAnimation` 逐帧重画，让线跟着行一起动。
- 功能：分组折叠（行尾箭头）、**自动收缩手风琴**（开关 + 手动覆盖）、全部展开/收起、阅读进度、scrollspy（活动项 + 活动链连线染色）、思维导图弹窗（滚轮以光标为锚点缩放 / 拖拽平移 / 重置 / 全屏，markmap 同款共享主干连线）。
- ⚠️ **连线绘制必须「先把坐标一次读完，再批量写 path」**：`getBoundingClientRect()` 与 `appendChild` 交替会让每次读都触发一轮完整同步布局（本项目约 1.3 万 DOM，24 个节点实测吃掉 446ms，打开导图 1.2 秒）。`drawLines` / `drawMindmapLines` 都按这个顺序写，改的时候别把读写交叉回去；滚轮缩放同理走 `scheduleLines()` 按帧合并。
- 图标沿用参考站：`mingcute:list-collapse-line`（手风琴）、`mdi:unfold-more/less-horizontal`（展开收起）、`ri:node-tree`（思维导图）——前两个图标集为此新增依赖 `@iconify-json/mingcute` 与 `@iconify-json/ri`，**新增图标前先确认图标集已安装**，否则 astro-icon 会整页报错。
- Swup 导航会替换面板 DOM，靠 `astro:page-load` / `swup:content:replaced` 重新 `initArticleToc()`（内部先销毁旧实例，重复调用安全）。
- 面板是**正文右侧的固定浮层**（对齐参考博客，2026-09-29 从侧栏搬出来）：`position: fixed; top: 8rem; left: calc(50% + 31.5rem + 1rem); width: 18rem`，仅在 `min-width: 101rem` + `hover:hover` + `pointer:fine` 下显示（门槛按「正文半宽 + 1rem + 面板 18rem 不溢出视口」反算，正文卡宽 63rem）。
- 垂直位置由控制器的 `syncDock()` 管：滚动 0 时面板顶与 `.post-intro-card` 顶对齐；信息卡上移越过 8rem 停靠线后钳制在 8rem 跟随；面板底边触到 `#post-container` 底后随文档滚走，不悬浮在评论区上。
- 为了给浮层让位，**文章页隐藏左右侧栏**（`MainGridLayout` 的 `NO_SIDEBAR_PAGE_TYPES` 已含 `"post"`），正文宽度在 `no-sidebar-pages.css` 里锁回 1008px —— 这个值原本由网格列算出，改成单列后会撑满整行、把浮层的位置挤没。侧栏组件配置仍在，只是文章页不渲染。
- 组件改由 `MainGridLayout` 在 `#swup-container` 内直接渲染（`{isPostPage && <SidebarTOC />}`，与参考实现的挂载位置一致）；`sidebarConfig` 里的 `sidebarToc` 已 `enable: false` 避免重复渲染，**要改回侧栏形式这两处必须一起改**。
- ⚠️ **旧的 `TOCManager`（`src/utils/tocUtils.ts`）已不在侧栏使用**，但仍被移动端 dock 的目录抽屉（`UnifiedDock.astro`）复用——要删之前先处理那一处。
- 左侧栏「全部文章」（`type: "postDirectory"` → `PostDirectory.astro`）已按站长要求全站关闭（`sidebarConfig.ts` 里 `enable: false`，配置保留便于恢复）。

### 5.7 导航栏配色与站点名资料面板（2026-09-29，对齐参考博客）

- **配色三变量**（定义在 `src/styles/tokens/colors.css`，亮/暗各一套）：`--navbar-bg`（三段椭圆的底，亮 `oklch(0.925 0 0)` ≈ 参考站 `#E7E7E7` / 暗 `oklch(0.19 0 0)`，**实色、无阴影**）、`--navbar-highlight-bg`（滑动高亮块，亮纯黑 / 暗纯白）、`--navbar-highlight-text`（落在高亮块上的文字，与底色相反）。⚠️ 反色规则的选择器必须用**本项目的 `nav-item-active`**（写在 `navbar-new.css`，同时覆盖当前项与 `:hover`）；参考实现那边叫 `is-highlighted`，照抄会不生效、文字直接消失在黑底里。
- **导航栏不再随滚动收起**（2026-09-29 按要求移除 auto-hide）：`scroll-handler.ts` 只维护滚动 20px 后的 `scrolled`（收缩成球）标记，不再加 `navbar-hidden`；`swup-lifecycle-controller.ts` 里对应的那段也一并删了（只保留清理残留 class）。要恢复收起行为得同时改这两处。
- **下拉菜单**（`src/styles/components/dropdown.css`）与面包屑下拉同一套语言：1.5px `--deep-text` 实边框 + 纯色底 + 45° 小角。⚠️ 三个必须注意的点：① `DropdownPanel` 的根元素带 `.float-panel`，而 `.float-panel` 的规则在同文件更靠后且优先级相同，改卡片外观要用 `.float-panel.dropdown-content` 才盖得住；② `.float-panel` 的 `overflow: hidden` 会裁掉小角，要显式 `overflow: visible`；③ `.float-panel` 的 `top: 5.25rem` 在卡片改 `relative` 后会让它整体下移，要显式 `top: auto`。
- **高亮块上的反色**还要盖住 `.navbar-link-text`（触发器内层 span 自带 `:hover { color: var(--primary) }`），并隐藏该 span 的渐变下划线（`scaleX(0)`）—— 黑底上一条下划线很脏，参考站也没有。
- **站点名资料面板**：组件 `src/components/layout/NavbarProfileCard.astro` + 样式 `src/styles/components/navbar-profile-card.css`，通过 `Navbar.astro` 挂载。**触发方式是悬浮**（鼠标移到站点名上出现，移开 140ms 后收起），触发器**不是**组件自带的按钮，而是 Navbar 左段的站点名按钮（带 `data-nav-profile-trigger`）——改导航栏结构时别把这个属性弄丢；Logo 仍单独是回首页的链接。
  - ⚠️ **站点名触发器不允许有任何外观变化**（悬浮、展开都不变色、不变黑、不降透明度）——站长 2026-09-29 明确要求，别再加 `is-open` 反色或 hover 效果。
  - ⚠️ **不要给它加遮罩层**：悬浮交互下遮罩会拦住「站点名 → 面板」的鼠标路径，还会触发自身 mouseenter 把面板关掉（这个坑踩过一次）。
  - 面板两栏（照参考站）：左栏 18.5rem = 身份 + 社交 + 文章热力图（12 月 × 月内 4 周段），右栏自适应 = 三个倒计时 + 两个事件进度条；卡片 min 33.5rem / max 38rem。
  - 数据：热力图在**构建期** `getCollection("posts")` 统计当年发文量（跨年后需重新构建）；倒计时与事件进度在客户端按当天算，事件日期（国庆节 10/1、建站日取 `siteConfig.siteStartDate`）通过 `data-events` JSON 传入。
  - 「其他站点」：列表在**构建时**直接读 `daohang` 集合里**直接父目录为「我的网站」**的条目（文件夹判定与 `projects.astro` 的 `getFolderCategory` 一致），所以在 `/projects/` 增删站点后这里自动跟着变 —— **不要再回到 navBarConfig 里手抄一份**（`personalSites` 字段已删除）。面板显示的名字取导航 md 的 `name`。
  - **点热力图格子看当月文章**：格子是 `<button>`，构建期把「今年的文章」按月份存成 JSON 内联在组件上（标题 + 链接 + 日期），点格子切到 `posts` 态渲染；返回按钮回 default。右栏三态（default / site / posts）都用 `data-view` + `.nav-profile__view--*` 切换，卡片高度始终锚在左栏、切换不跳动。
  - 仍未移植：参考站的节假日 / 文章元数据 API（本项目不需要，热力图与文章列表都在构建期算好了）。
- **「分类」下拉（2026-10-26 引入，⚠️ 2026-10-29 起未启用）**：曾占导航栏第 4 位（「文章」之后），现 `navBarConfig` 里**已无 `dynamicSource` 项**，`resolveNavLinks()` 检测不到就直接返回原链接（不影响其它导航）。机制代码全部保留 —— `src/utils/nav-categories.ts`、`DropdownMenu` 的 `grid` 变体、`navCategoryConfig`；将来想恢复，在 `navBarConfig` 加回 `{ name: "分类", dynamicSource: "post-categories" }` 占位即可，渲染时由 `resolveNavLinks()` 读 `posts` 集合、按目录前缀建树后注入；**新建 `src/content/文章/<分类>/` 文件夹，下拉里自动多一项**。桌面 `Navbar.astro` 与移动抽屉 `NavMenuPanel.astro`（经 `MainGridLayout` 的 `navLinks`）走同一份；底部 Dock 打开的 `MobileMenuSheet` 是另一套手写 groups，恢复时同样要调 `getNavCategoryLinks()`。
  - ⚠️ **外观完全走站内下拉语言，别另起一套**（2026-10-26 站长否掉了毛玻璃版）：`DropdownMenu.astro` 有 `variant: "list" | "grid"`，Navbar 按 `dynamicSource` 传 `grid`，但两者都渲染同一个 `.dropdown-content` —— 白底 + 1.5px `--deep-text` 描边 + 左上小角 + `.dropdown-item` 的浅灰 hover。**grid 只改排列**：`dropdown.css` 的 `.dropdown-grid` 负责列数与内边距，不碰背景/边框/圆角/阴影，也不要删那颗 `::before` 小角。
  - 排列：**固定两列**（`.dropdown-grid` 的 `grid-template-columns: repeat(2, minmax(10.5rem, 1fr))`），5 个分类排成 3 行。**多级分类**靠 `depth` 缩进平铺（缩进加在项的行内 `padding-left`），不做嵌套 flyout。改列数只动这一处。
  - ⚠️ **别给 `DropdownPanel` 的 class 加 `overflow-y-auto` / `max-h-*`**（2026-10-26 踩过）：Tailwind utilities 层压过 `dropdown.css` 的 components 层，`overflow-y:auto` 还会让 `overflow-x` 计算成 auto，结果每张下拉底部都多出一条横向滚动条。面板本来就不该滚动，`overflow: visible` 是给小角留的。
  - 图标沿用 astro-icon 的 `material-symbols:folder-outline`（`NavBarLink.icon`），一级分类才有图标，子分类只缩进不重复画文件夹。
  - 篇数：`navCategoryConfig.showCount`（当前 `false`，卡片上不显示）。列表式下拉的 `.dropdown-item-count` 渲染逻辑还在，只是 count 为 undefined 时不输出。
  - ⚠️ 导航高亮改成「**最长命中路径优先**」（`Navbar.astro` 的 `detectActiveItem`）：进 `/categories/技术分享/` 时只亮最具体的那一项，不会把所有前缀相同的项一起点亮（例如不会既亮「图谱」又亮别的）。改高亮逻辑时别退回 `some()`。
  - ⚠️ **点击展开（`.dropdown-open`）且鼠标不在按钮上时不要反色**（`navbar-new.css` 末尾那条 `:not(:hover)` 规则）：鼠标要移向下方面板必然离开按钮，此时若还套用反色白字，白字会压在浅灰胶囊上让整项消失。

### 5.7.1 导航动效层（2026-10-29 照参考站移植）

导航栏的「衔接动作」由四块拼成，**样式在 `src/styles/layout/navbar-dropdown.css`（经 `main.css` 导入），逻辑在 `src/utils/navbar-*.ts`**：

| 模块 | 文件 | 职责 |
|---|---|---|
| 共享下拉面板 | `utils/navbar-dropdown-controller.ts` | 整条导航**只有一只**面板，悬停哪项就滑到哪项下方；定位、宽高过渡、指针滑动、键盘钉住、悬停药丸 |
| 激活态动效 | `utils/navbar-active-motion.ts` | 最长命中判定激活项、高亮块滑动、浮动图标 FLIP |
| 滚动收缩布局 | `utils/navbar-scroll-layout.ts` | 滚过 80px 左右两段收成球、贴到中段两侧（px 由 JS 实测） |
| 右段工具面板 | `utils/navbar-tools-panel.ts` | 搜索 / 公告 / 明暗主题 / 背景风格 / 配色预设（移动端与旧顶栏），缩放浮出 + 行错峰；桌面端入口在灵动岛设置面板 |

- **面板结构**：`DropdownMenu.astro` **只输出触发器**（`data-dropdown-index` 与项序号配对），内容页由 `Navbar.astro` 集中渲染在 `.navbar-dropdown-panel` 里，靠 `data-dropdown-page` 配对、`is-active` 交叉淡换。加导航项不用改控制器，序号自动跟上。
- ⚠️ **触发器类名是 `is-dropdown-open`**（控制器写），不是旧的 `dropdown-open`。`navbar-new.css` 里那几条「展开态不反色」的规则已同步改成新类名，改回去会让展开时白字压浅底消失。
- ⚠️ **图标坑位所有项都要留**（`.navbar-trigger-icon` 恒为 `visibility: hidden` 占宽，图标由 `.navbar-moving-icon` 浮动层绘制）。参考实现只给激活项留坑，切换时整条导航会因宽度变化重排；本站改良成统一留位，布局恒定。别为了「省一点空白」改回条件渲染。
- **浮动图标颜色**：高亮块常驻在激活项上（黑底），所以 `.navbar-nav.nav-has-active .navbar-moving-icon` 默认反色；鼠标悬停到**别的**项时用 `:has(> .dropdown-container:hover:not(.nav-item-active))` 恢复深色，否则白线压在浅灰胶囊上等于消失。
- ⚠️ **工具面板必须挂在 `.navbar-segments` 下**，不能塞进 `.navbar-seg--right`：右段滚动收缩后 `overflow: hidden` 会把面板裁掉。水平位置由控制器实测并钳制在视口内（`--tools-anchor-x` 同时给指针位移和缩放原点用，动画只跑 `opacity` / `transform`）。
- ⚠️ **`.navbar-dropdown-page` / `.nav-tools-box` 里的行不要再各自刷底色**：底色由滑动药丸（`.navbar-dropdown-highlight` / `.nav-tools-highlight`）统一提供。覆盖 `dropdown.css` 与 `utilities.css` 里分层内的 hover 底色靠「未分层样式优先于 `@layer`」这条级联规则即可，**不要新加 `!important`**（§4.2）。
- ⚠️ **行悬停不要写成 `color: var(--primary)`**：本站 primary 是灰阶（`oklch(0.30 0 0)`），比 `--deep-text`（`0.10`）浅一大截，hover 时文字会「褪色」成灰。参考站能用是因为它的 primary 是彩色。
- **公告弹窗**用原生 `<dialog>` + `.privacy-modal` 外壳（`Navbar.astro` 内，`data-nav-announcement-close` 统一关闭），内容取自 `announcementConfig`；脚本里判 `target` 要用 `Element` 而不是 `HTMLElement`——关闭按钮里包着 `svg`，点中图形时 `target` 是 `SVGElement`。
- 工具面板文案键（`tools` / `theme` / `themeLight` / `themeDark` / `themeSystem` / `gotIt` / `viewDetails`）按 §7 同时加了 `i18nKey.ts` 与 `languages/zh_CN.ts`。

### 5.8 动态页左栏筛选（2026-09-30）

`/moments/` 是两栏：左栏 240px（搜索 / 日历 / 标签，`position: sticky`），右侧是原来的时间线。结构 + 内联脚本在 `src/pages/moments.astro`，样式在 `src/styles/pages/moments-filter.css`。

- **筛选是纯前端的**：全部动态本来就渲染在页面里、靠 `.wx-feed-hidden` 分批揭示，筛选只切显隐、不发请求。
- ⚠️ **要与两份懒加载共存**：分批揭示有两份实现 —— 本页内联脚本那份，以及 `swup-lifecycle-controller.ts` 里那份（受保护、不许改）。所以筛选**激活时接管**（显示全部命中项 + 隐藏「加载更多」与顶部置顶块），**清空后交还**；并 **Swup 导航后重置筛选**，不依赖两者的执行先后。
- ⚠️ **CSS 里三者的顺序决定胜负**（特异性相同）：`.wx-feed-pinned-copy`（置顶副本默认隐藏）→ `.is-filter-hide` → `.is-filter-match`（**必须放最后**）。顺序一改，置顶副本就会从筛选结果里消失（踩过一次）。
- 置顶那 2 条**也渲染进 feed**（排最后、默认隐藏），筛选时作为普通项被匹配；无筛选时仍由顶部置顶块展示，不重复。
- 卡片 wrapper 的筛选属性：`data-tags` / `data-date` / `data-month` / `data-search`（正文去 Markdown + 标签 + 位置的小写串）；日历数据（每天/每月条数）由构建期内联。
- **手机档（≤768px，与 MobileDock 同断点）左栏整块收进右下角**：右下角竖排 3 个按钮（`.wx-mobile-tools` / `.wx-mobile-tool`，结构在 `moments.astro`、样式在 `moments-filter.css`，只在本页存在）。**默认不显示**，浮岛一收起（`is-hidden`）才和 FloatingDock 那列一起出现、排在它上方同列；点谁弹谁 —— 浮层就是左栏那块 `.wx-filter`，`data-mobile-view` 决定显示哪一组、`.is-mobile-open` 决定开合；再点一次同按钮 / 点外部 / Esc 收起，点浮层内部（选日期、选标签）不收起；浮岛回来时浮层自动关。769–1023px 没有浮岛，保持「左栏堆叠在内容上方」的原形态，两档互不干扰。
  - ⚠️ 手机上给 `.wx-filter` 改 `position: fixed` 时**必须显式写 `top: auto`**：基础规则里的 sticky `top: 5.5rem` 仍在，`fixed` 同时拿到 `top` 与 `bottom` 时按 `top` 定位，浮层会被顶到屏幕上方（踩过一次）。
  - ⚠️ **显示时机与列位由站长定死**（2026-09-30 反复三轮才对）：浮岛在 = 这 3 个按钮不显示；浮岛收起（右下角冒出 FloatingDock 的 `···`/`↑`）= 它们出现并**与 FloatingDock 同一右边缘、接在它上方**（`bottom` 让开浮坞两个按钮），整列连成一串。别再改成"一直显示"或"另起一列"。
  - ⚠️ **手机档另外藏掉了 FloatingDock 的「展开」**（`#ud-toggle-btn` / `#ud-stack`，只在本页、≤768px）：它展开的那一列会和这三个按钮叠在一起，本页也用不到那几个抽屉（标签/搜索/日历本页左栏都有）。规则在 `moments-filter.css` 末尾，用页面级 `:has()` 限定；**「回顶部」保留**、**桌面档不动**（桌面没有这三个按钮、不会重叠，浮坞还是本站唯一的主题/音乐入口）。这一列因此只剩一个按钮，三个按钮与浮层的 `bottom` 也相应只让开一个按钮的高度。
  - ⚠️ 信号来源：浮岛（`MobileDock`）在**布局里排在本页内容之后**，本页脚本执行时它还不存在 —— 所以 `#mobile-dock` 一律「用的时候再取」（滚动事件 + 元素首次出现时才挂 `MutationObserver`），别在脚本顶部就 `getElementById` 存起来（会永远绑不上，踩过一次）。

### 5.9 右下角浮动按钮规格（2026-09-30，对齐参考博客）

- ⚠️ **2026-10-05 起悬浮坞不再有「标签 / 分类 / 公告」三个按钮**（站长要求，桌面端与移动端同时去掉）：那三个抽屉（`#dock-drawer-tags` / `#dock-drawer-categories` / `#dock-drawer-announcement`）、按钮→抽屉映射、以及只服务它们的 `.dock-tag-*` / `.dock-tags-list` 样式（`src/styles/components/floating-dock.css`）一并删除。展开列（`#ud-stack`）现在只剩 **音乐 + 主题**；标签/分类走导航栏入口，公告走 `Announcement` 小组件（别再往悬浮坞里加回去，除非站长明确要求）。
- **桌面端悬浮坞**（`src/components/layout/UnifiedDock.astro` 的 `<style>`）：按钮 50×50（`3.125rem`）、圆角 `1.25rem`、**2px 实色描边**（`--deep-text`）、纯色底（`--page-bg`）、无毛玻璃无阴影，悬停/按下**反色**；图标 `1.875rem`；悬浮坞贴边 1.25rem、按钮间距 0.75rem（对齐参考站 `.dock-btn` / `.floating-dock`）。
  - ⚠️ **收起状态那一列要 `display: none`**（`.ud-stack:not([data-expanded="true"])`），否则它虽然没内容却仍占一个 0.75rem 的间距，悬浮坞里会多出一道空档。
- ⚠️ **手机底部那条浮岛（`MobileDock` + `src/styles/components/mobile-dock.css`）不在这次统一范围内，保持原样**（透明按钮 + 中间凸出的黑色圆钮 + 胶囊圆角）—— 站长 2026-09-30 明确要求改回来，别再顺手「统一规格」。它的总高 `4.25rem`（按钮 3.25rem + 上下留白 0.5rem）被 `dock-drawer`、动态页那 3 个按钮的 `bottom` 偏移按写死的值引用，**改它高度要同步改那两处**。
- ⚠️ **图标空白 = sprite 丢符号**（本次踩到）：页面里的 `<Icon>` 默认走 astro-icon 的 sprite（`<use href="#ai:…">`），这份 sprite 有已知的丢符号问题（`src/components/common/Icon.astro` 就是为绕开它而写的包装组件）。症状是图标**整块空白**而不报错，`document.querySelector("symbol#ai:…")` 能确认缺没缺。判断/修复：给那个 `<Icon>` 加 `is:inline`（路径直接内联），或改用 `@/components/common/Icon.astro`。

### 5.21 导航首位补回「主页」（2026-11-03）

- **现状顺序**：主页 / 导航 / 文章 / 动态 / 兴趣 / 关于。
- **为什么加回**：2026-10-29 删掉「主页」的理由是「左上 Logo 本身就是 `<a href="/">`」，但视觉上 Logo 只是「头像 + JOJOSTAR」的胶囊，没有可点暗示，站长自己在导航里找不到回首页的路。**别再以「Logo 能回首页」为由删掉这一项。**
- **两份导航要一起改**。桌面在 `src/config/navBarConfig.ts` 的 `links` 首位放 `LinkPreset.Home`。手机在 `MobileMenuSheet.astro` 的 `.menu-sheet__quick` 里保留主页、网站导航和背景切换，`groups` 单独维护文章、动态、兴趣、关于四组直达链接。

**手机菜单 · 像素小屋（2026-12-12）**。手机浮岛和菜单在 Swup 容器外，`MobileDock.astro` 等页面解析完成后单次绑定原生 `dialog`，每次打开时更新当前路径、背景和设备时间。当地 06:00 到 18:00 之前显示白天，其余时间显示夜景，开启期间按分钟校时。窗景下的快捷行包括主页、网站导航、音乐与背景。搜索和主题位于底栏，主题调用 `setTheme`。点击遮罩、关闭、链接或按 Esc 可收起，切页和进入桌面宽度也会关闭并释放时钟。窗景使用 `MenuCottage.astro` 内联绘制，16 个图标在 `MenuPixelIcon.astro`，图谱继续受 `siteConfig.pages.categories` 控制。共享样式沿用 `components/mobile-menu-sheet.css`，账号区样式留在 `components/editor.css`，减少动态时关闭动效。
- ⚠️ **高亮别删那个特判**：`src/utils/navbar-active-motion.ts` 的 `pathMatches()` 里 `if (hp === "/") return cp === "/";` —— 去掉后 `startsWith("/")` 对任何页面都成立，「主页」会在全站常亮。

### 5.20 导航收敛：七张技能图合并为单一「技能」入口（2026-11-02）

- **改了什么**：原先「开心」下拉里挂着 7 个技能图入口（计算机基础 / 前端技能图 / 后端技能图 / Agent 开发 / 音乐（修行录）/ 英语（修行录）/ 理财（修行录）），菜单过长。现合并成**唯一一项「技能」**，落在 `/skills/`（前端技能图），图标 `material-symbols:account-tree-rounded`。
- **只删导航入口，不删路由**：`/cs/` `/skills/` `/backend/` `/agent/` `/music/` `/english/` `/finance/` 七条路由、七套 `src/data/*Skills.ts`、`src/components/skills/*`、`page-type.ts` 的 `SKILL_GRAPH_PATHS` 与 `skills` 页型（满宽无侧栏）**全部原样保留**。页间跳转靠每页顶部的 `SkillGraphSwitch` 切换条，它才是七张图的真正总入口 —— 别再把它当装饰删掉。
- **两份硬编码要同步改**：桌面走 `src/config/navBarConfig.ts` 的 `recordChildren`，「兴趣」分组；移动端抽屉 `src/components/layout/MobileMenuSheet.astro` 的 `groups` 是另写的一份（**不从 navBarConfig 读**）。以后增删「兴趣」下拉项，两处必须一起改，否则手机端和桌面端会不一致。
- **「兴趣」默认跳转**：仍是 `/books/` → `/movies-games/` 兜底；最后一档 2026-11-26 起改为 `/life/places/`（更新日志已移到「关于」，见 5.25）。

### 5.19 动态图片写在正文（2026-10-21）

- **约定**：动态（moments）的图片一律以标准 Markdown 语法写进**正文**，一行一张，不再写 frontmatter 的 `images`。目的是让 Obsidian 打开 md 时能直接看到图。

  ```markdown
  ---
  published: 2026-10-20 12:06:46
  tags:
    - 日常
  ---

  用了半年了才知道…

  ![](https://img.jojocode.cn/file/blog/moments/xxx.jpg)
  ```

- ⚠️ **必须写空 alt**（`![](url)`）。开了 alt 会被 `rehype-figure`（`src/plugins/rehype-figure.mjs`）包成 `<figure>` + `<figcaption>`，卡片里就多出一行图注。
- **网页端外观不变**：`MomentCard.astro` 用 `src/utils/moment-media.ts#resolveMomentMedia()` 把图片从正文抽出来统一排九宫格（固定三列等宽：1 张单张 4:3 大图 / 2、4 张两列 / 其余三列 / 最多 9 张、第 9 格压暗 +N），所以写在正文哪个位置都一样。`.mp4` 等视频扩展名会被分流到视频区。
- ⚠️ **`<Content />` 不会重复渲染这些图**：`src/plugins/remark-strip-moment-images.mjs` 在 mdast 阶段摘掉图片节点，且只对 `/src/content/动态/` 生效（靠 `file.path` 判断，路径是 URL 编码的，需 `decodeURIComponent`）。**没有这个插件页面上会出两份图**。
- **迁移期两种写法都认**：旧的 `images` 字段保留在 `src/content.config.ts` 的 schema 里，与正文图片合并去重（正文在前）。等存量 `images` 彻底清空后再下线 schema 字段与 `.pages.yml` 的同名字段。
- **改任何动态相关的摘要 / 缩略图逻辑都要先 `stripMomentMedia()`**，否则 `![](https://...)` 会混进摘要和搜索索引。现已知消费点：`MomentCard.astro`（九宫格 + 评论摘要）、`moments.astro`（置顶预览 + 筛选索引）、`RecentItems.astro`（侧栏缩略图）、`content-utils.ts`（归档标题）。工具集中在 `src/utils/moment-media.ts`，别各处自己写正则。
- **AstrBot 插件已同步**：`blog_writer_core.py#build_moment_md` 新发的动态直接写正文格式。存量迁移脚本 `scripts/动态图片迁入正文/index.mjs`（幂等，带 `--dry-run` / `--sample=<片段>`）。
- **心情标签（2026-11-02）**：`tags` 第一项当心情，由 `src/utils/moment-mood.ts#splitTags()` 拆成「心情 + 其余话题」——心情渲染到卡片右上角（emoji + 两个字，八套 `--mood-*` 配色在 `tokens/colors.css`，浅深各一份），剩余标签继续留底部当话题。**词表未命中的标签（如「额的圣剑！」「功能」）不算心情**，免得非情绪词抢占头部；要加新心情改 `MOODS` 的 aliases 即可，颜色复用现有八套。
- ⚠️ **九宫格规则写了两份**：`MomentCard.astro` 的 scoped 样式 + `src/styles/features/moments.css` 里 `#moments-feed` 与 `#pinned-feed` 两块。后者带 ID 选择器、特异性更高，**只改组件不生效**（2026-11-02 踩过：构建后 cell 仍是旧的 100×100），改尺寸/列数必须两份一起改。

### 5.21 站点身份「jojostar」（当前值）

- `src/config/siteConfig.ts`：`title` = **jojostar**，`subtitle` =「jojo 的个人博客」，`site_url` = `https://jojocode.cn`，`navbar.title` = **jojostar**（导航栏与站点名同名，不存在「导航栏一个名、标签页另一个名」的情况）。
- ⚠️ **一处配置牵动多处**，改 `siteConfig.title` 前先想清楚：首页名字徽章 `homeConfig.nameBadge`（**直接取 `siteConfig.title`**）、浏览器标签页标题后缀（`Layout.astro` 的 `${title} - ${siteConfig.title}`）、`og:site_name`、SEO 结构化数据 `name`、Artalk 评论的 `site`、TTS 的 `artist`。
- ⚠️ **导航栏标题是独立字段**：`siteConfig.navbar.title`，`Navbar.astro` / `NavMenuPanel.astro` 只在它为空的时才回退 `siteConfig.title`。要改导航栏名字得改那一处。
- ⚠️ **两处硬编码文案必须手动跟着改**（grep `siteConfig.title` 抓不到）：`src/utils/tab-title-controller.ts` 的「欢迎回来，这里是…」、`src/config/homeConfig.ts` 的对话 intro。改名时**直接全仓 grep 中文旧名**最保险。
- 文档同步：`README.md` 标题、`AGENTS.md` 与 `CLAUDE.md` 第 1 节名称表、`.pages.yml` 首行注释。
- **不动的地方**：`src/content/更新日志/` 与 `src/content/` 里的历史记录 —— 那是当时的真实状态，改了就失真。

### 5.22 左下角唱片播放器（2026-10-29 新增，从参考站搬入）

- **三件套**：`src/components/features/MusicPlayerWidget.astro`（结构 + 一次性初始化）、`src/utils/music-player-controller.ts`（形态机/拖拽/列表，约 1070 行）、`src/styles/features/music-player.css`（约 838 行，由组件自己 import，不进 `main.css`）。
- **挂载点**：`src/layouts/Layout.astro` 的 `<slot />` 之后（`#swup-container` 外，跨导航持久，播放不中断）。用 `window.__musicPlayerWidgetReady` 守卫，切页后不会重复绑定（实测二次点击只切一态）。
- **三态**：`data-state="disc|pill|bar"` —— 未播放只有圆碟；播放中收成「唱片 + 歌词」胶囊；悬停/点击展开成完整控制条。面板开合用 `data-panel="open|closed"`，歌单与歌词共用同一张向上生长的卡。
- **⚠️ 引擎不要另起炉灶**：播放内核仍是 `MusicManager` 的 `window.__fireflyMusic`（`src/components/features/MusicManager.astro`），组件只消费 `fm:*` 九个事件（init/track/time/play-state/mode/volume/lyrics/lrc-index/error）。**改事件名必须两边一起改**，且 `src/components/features/music-visualizer/*` 与音乐页也挂在这套 API 上。
- **⚠️ 类名隔离**：根节点靠 `data-mp-widget` 定位。`music-player-widget` 这个类被旧的 `MusicPlayer.astro`（音乐页小组件）占着，控制器里若改回按类名 query，会抓到旧组件、新播放器直接失效。
- **开关**：`musicPlayerConfig.showInNavbar`（`src/config/musicConfig.ts`）为 `false` 时组件带 `hidden` 不显示；`hidden` 的 `display:none` 会被 `.music-player{display:flex}` 覆盖，所以 `music-player.css` 里另有一条 `.music-player[hidden]` 兜底。
- **歌单来源**：`mode: "local"` 时读 `src/content/影视/music/`（经 `/music-playlist.json`），`mode: "meting"` 时走配置里的 API。懒加载 —— 点唱片或播放键才 `init()`，不点不发请求。
- **拖拽**：位置存 `localStorage["music-player-pos"]`（`{left, bottom}`）；抓取点用 `DRAG_EXCLUDE` 排除按钮/进度条/音量/歌单列表，因此点这些区域不会误触发拖动。首帧位移需超过 4px 才判定为拖拽（真实鼠标逐帧移动没问题；自动化测试一步跨出元素会判不出，要用小步移动复现）。
- **移动端隐藏**（≤768px，`@media` 末尾）：小屏没有音乐入口，`MobileDock` 不含音乐。要上小屏得另做紧凑布局。
- 旧的右下角悬浮坞音乐入口（`UnifiedDock` 的 `ud-music-btn` + `dock-drawer-music`）已删除；`src/components/controls/FloatingDock.astro` 是未被任何页面 import 的死文件，里面还留着同名抽屉，需要时一并清。



### 5.18 归档页（2026-10-20 整页照参考站重做）

- **结构**：`src/pages/archive.astro` = PageTitle（stacked，eyebrow `Archive` + 座右铭 `archiveMotto`）→ `ArchiveStats.svelte`（四格：全部文章 / 创作跨度天数 / 本月文章 / 年进度 + 一句节奏评语）→ `ArchivePanel.astro`。
- **三视图归档树**：`ArchivePanel.astro` 只负责 toolbar（面包屑 + 筛选胶囊 + 全部收起）和三个 `data-archive-view` 容器；树节点由 `ArchiveTree.astro` 递归渲染，分组在**构建期**由 `src/utils/archive-data.ts#buildArchiveViews()` 算好（时间=年/月，分类，标签），浏览器只切视图、开合分支。
- **交互全在** `src/utils/archive-panel-controller.ts`：整棵面板一个 `AbortController`，`registerArchivePanel()` 里挂 **`window.addEventListener("swup:content:replaced", …)`** 重新 mount（旧面板监听器随节点一起销；⚠️ 这里必须是 `window` 不是 `document`，见 §11.4）。⚠️ 面板没被脚本标记 `data-enhanced` 之前 toolbar 是 `visibility: hidden`（避免退化态闪一下），所以**脚本没重挂上页面就看不到筛选胶囊** —— 2026-10-20 就因为写成 `document` 踩过一次。
- **筛选靠 URL**：`?tag=` / `?category=` / `?uncategorized` 由控制器读取，命中词并进面包屑；`ArchiveStats` 也读同一组参数改口径（本标签文章 / 本分类文章）。
- **文章分类不在 frontmatter 里**：本站分类 = 文件目录，`archive-data.ts` 用 `getCategoryFromId(entry.id)` 取，别去读 `entry.data.category`（posts 集合没这个字段）。
- 已删除的旧实现（年份下拉 + 活动热力图 + 类型 Tab 筛选的 `ArchivePanel.svelte` / `ArchiveHeatmap.astro`）不再存在于仓库，需要时从 git 历史取。

### 5.17 笔记同步范围约定（2026-10-08，Syncthing）

- **手机↔电脑的笔记同步只覆盖三个目录**：`src/content`（`notes` 已于 2026-10-08 并入其中）、`src/临时收集`（实测合计 42.5MB / 1157 个笔记 + 546 张图）。
  做法是「只把这三个目录作为 Syncthing 文件夹共享」，所以 `components/ layouts/ pages/ styles/ config/ utils/ i18n/ types/ plugins/`、`src/assets/`、
  `content.config.ts`、`orphaned files output.md`、`.obsidian/`、`.trash/` 等**永远不进同步**——不需要写排除规则。
- ⚠️ **以后新增要同步的目录**（例如再开一个新的笔记根目录），必须同时在**服务器 / 电脑 / 手机三边**都加一个 Syncthing 文件夹，否则手机端会缺文件。
- ⚠️ **同一台设备上只能有一个同步方案**：启用 Syncthing 前必须禁用 `nutstore-sync`，`obsidian-git` 也保持禁用；两个同步插件并存会互相覆盖。
- 完整步骤（服务器 compose、三台配对、文件夹映射表、验证清单、常见坑）见 `docs/note-sync-setup.md`。
- 发布链路不受影响：仍是站长手动 `git commit + push`，同步方案不碰站点代码。

### 5.16 大块数据不再内联：按需拉静态 JSON（2026-10-05）

- **音乐播放列表**：bangumi 的 music 条目（约 30KB）原先内联进每页 HTML，而且是**三份**（悬浮坞的 `MusicPlayer`、侧栏 `Music` 小组件、`MusicManager`）。现在只在 `/music-playlist.json` 输出一次（构建逻辑统一在 `src/utils/music-playlist.ts` 的 `getMusicPlaylist()`，顺手去掉了客户端用不到的 `published` 字段），由 `MusicManager` 在 `init()` 时 fetch 一次（`playlistUrl` 经 `define:vars` 传入）。`MusicPlayer` 不再接收 `externalPlaylist` / `metingApiBase`（那套「外部歌单注入」路径已删：管理器自己就会加载），init 后由 `fm:init` 事件同步 UI；播放行为不变。
- **资料卡「点格子看当月文章」**：`postsByMonth`（今年 364 篇，约 51KB）原先内联在 `data-posts`；现在只在 `/profile-posts.json` 输出（`src/pages/profile-posts.json.ts`），卡片脚本**首次点格子**时才 fetch 并缓存（`ensurePosts()`）。热力图本身照旧服务端渲染（只有 12×4 个数字），页面加载时不发这个请求。
- **Spine 看板娘**：关闭状态下也从 `define:vars` 里排除配置（原先关着也要背 12KB）；`enable: false` 时脚本照样会跑但拿到的只是 `{ enable: false }`。
- 实测：**每一页少 140KB**（首页 557.7→417.5KB、/projects/ 599.4→459.2KB、文章页 981.9→841.8KB）；两个 JSON 分别 27.8KB / 43.4KB（gzip 4.1 / 8.7KB）。
- 排查套路：整页里「内联 `<script>` 中 `JSON.parse` 一大坨字符串」的地方就是可疑点；大 JSON 一律走 `src/pages/*.json.ts` 端点 + 用时 fetch。
- ⚠️ **已知可优化（本次未做）**：`MusicManager` 的 `resolveMetingTracks` 在 init 时会把**所有**带 `metingId` 的曲目逐个请求 meting API（当前歌单 94 首），只解析当前播放的那首会明显更快。

### 5.15 「全部文章」目录只在文章阅读页渲染（2026-10-05）

- **悬浮坞里的「全部文章」抽屉**（`UnifiedDock.astro` 的 `#dock-drawer-posts` → `PostDirectoryList`：365 条树状列表，实测约 257KB HTML）原先**每一页都背**。现在用服务端 `isPostDetailPage`（`/posts/<slug>/`；列表页 `/posts/` 与分页 `/posts/N/` 用负向先行断言排除）包住渲染，非文章页 HTML 里不再有目录（实测 /projects/ 856KB → 599KB；9 个非文章页的 `data-post-slug` 全为 0，365 篇文章页照旧保留）。另外「文章」按钮本身在 ≥769px 是 `display: none`（`#ud-toc-btn, #ud-posts-btn`），这个抽屉主要在手机端用，桌面端看全部文章走右侧栏的 `PostDirectory`。
- ✅ **不需要也不该加客户端补拉**：`#unified-dock` 就在 `#swup-container` 内（DOM 链 `#unified-dock → #swup-container → #main-content-wrapper`），SPA 导航时悬浮坞整块被 Swup 换成新页面的版本、内联脚本一并重跑 —— 首页点进文章页时目录、当前文章高亮、「文章」按钮都是自然就位的。2026-10-05 试过「取一张文章页的 HTML 再注入目录 + 手工补脚本」的补拉写法，是纯死代码（Swup 已处理），别再走那条路。三条路径已在浏览器实测：文章页整页加载 / 首页 / 首页→文章 SPA。
- ℹ️ 组件真身是 **`components/layout/UnifiedDock.astro`**；仓库里另有历史遗留的 `components/controls/FloatingDock.astro` 与 `components/layout/MobilePostToolbar.astro`，**已无人 import**（旧文档与注释里仍可能用 FloatingDock 指代现在的悬浮坞），改悬浮坞别改错文件。

### 5.14 四个页面已下线（2026-10-03）

- **/schedules/ 日历、/bills/ 账单、/apps/ 应用展示、/music/ 音乐页面**的路由文件与导航入口（导航栏 + 移动菜单的「我的」分组）已删除。
- ⚠️ **`/music/` 这个路由 2026-10-29 被重新占用了**：现在是「音乐（修行录）」技能图（`src/pages/music.astro`），和当年那个音乐播放页毫无关系。别再按「音乐页已下线」去理解这个路径，也别因为它跳过来就把这个页面删了。
- 「兴趣」分组（原「记录」，2026-10-29 改为「开心」，2026-12-14 改为「兴趣」）的默认跳转：/books/ → /movies-games/ → /life/places/（兜底**不用** /music/，原因同上；2026-11-26 前兜底是 /changelog/，更新日志移到「关于」后改掉了）。
- ⚠️ **不要顺手删这几个集合与内容**：bills(117) / schedules(7) / apps(1) 的 schema 与 md 都还在（页面先下线、数据保留），SiteStats 仍在用 bills 统计。想彻底清掉要站长确认。
- ⚠️ **音乐功能与音乐页面无关**：右下角悬浮坞的音乐按钮/抽屉 + musicConfig + bangumi 的 music 条目是另一条链路，删页面时不要动它们。

### 5.15 笔记（notebooks）功能已整体下线（2026-10-20）

站长要求私人笔记不再公开，`/life/notebooks/` 列表页与全部详情页已删除，现在返回 404。

- **删掉的东西**：`src/pages/life/notebooks/`（2 个路由）、`notebooks` 集合定义与注册、`.pages.yml` 两条集合、导航「笔记本」/ 移动抽屉 / 悬浮坞「笔记」按钮、`LifeStats`/`RecentItems`/`SiteStats` 三处统计、`page-type` 的 `notebooks-list`/`notebook`、`styles/pages/notebooks.css`、`NotebookCommentModal.svelte`、`NotebookComment.svelte`（早已无 import 的死组件）、`utils/notebook-chat.ts`、`types/notebook-chat.ts`
- **内容去向**：`src/content/笔记本/` 的 78 篇 md + 7 个 `_index.json` 已整体移到 `src/content/笔记本归档/`，并写进 `.gitignore`（**仓库是 PUBLIC，之前 md 原文在 GitHub 上所有人可读**）。该目录不在任何集合内，不进 git、不参与构建，但仍在 Obsidian 库根下可继续写
- ⚠️ **不要随手恢复**：恢复要同时补回集合 + 路由 + 导航入口 + `.pages.yml`；只恢复前半套会出现 `getCollection("notebooks")` 报错或死链
- ⚠️ **AstrBot BlogWriter 插件的 `/笔记` 命令已同步摘除**（2026-10-20）：它会把笔记 commit 进这个公开仓库，比页面 404 更危险。以后要发布笔记，先想清楚是不是真的要公开
- ⚠️ **git 历史里仍有这些笔记**：删除工作副本不等于从历史消失，彻底清除需要重写历史（`git filter-repo`），属站长决策

### 5.13 自用系列笔记：不进文章列表与 RSS（2026-10-03）

- 配置在 src/config/notesConfig.ts 的 notesHiddenFromLists（写分类文件夹路径，支持多级；前缀匹配整棵子树）。
  id 与配置值都先归一化、再按路径段匹配（Java笔记本 不会误伤 Java笔记本2）。以后增删就改这个数组一行。
- 生效点**只有三处**（都调 utils/content-utils 的 excludeHiddenNotes，纯过滤函数，不动 getSortedPosts 签名）：
  src/pages/posts/[...page].astro（文章列表页）、src/pages/rss.xml.ts、src/pages/rss.astro。
- **分类详情页 /categories/... 照常显示这些笔记**；首页、归档、搜索、统计计数、sitemap 都保持原样。
  想连首页/归档一起隐藏，就在对应页面的调用点再包一层 excludeHiddenNotes。
- 与 draft 的分工：draft 是「全站隐藏（dev 可见）」；本机制是「只从列表与 RSS 拿掉，详情页与分类页照常看得到」。
- 当前隐藏 304 篇：编程学习/{JavaWeb学习笔记,Python学习笔记,LangChain学习笔记,MySQL学习笔记,JavaWebAI} + Java笔记本 + 学习路线 + **已弃用**（17 篇，2026-10-22 追加：内容过时，站长只想在归档页留档）。
- ⚠️ 往这个数组加东西前先想清楚：**归档页永远看得到**（`archive.astro` 没包 excludeHiddenNotes，是刻意保留的回溯入口）。要连归档一起拿掉，得同时改 `archive.astro` 的调用点。

### 5.12 相册页（/album/）双模式照片桌（2026-09-30，2026-11-06 更新）

- **本地静态优先（2026-11-06）**：相册 frontmatter 的 `localFolder` 指向 `public/assets/images/albums/<目录>`，Astro 构建时递归扫描 AVIF/GIF/JPEG/PNG/WebP 并把 URL 嵌入页面；不需要图床、付款方式或 Token。完整使用步骤见 `docs/manage-local-albums.md`。
- **兼容回退**：`photos` 可补充显式 URL；仅当本地与 `photos` 都为空时，才使用 `imgbedFolder` 请求 `/api/manage/list`。`PUBLIC_IMAGEBED_API_TOKEN` 会注入浏览器，只能授予 `list` 权限，禁止上传、删除或管理权限。
- **双模式**：默认进入可拖动的散落模式，照片位置写入 `localStorage` 并在刷新后保持；可切换到照片墙模式继续使用 CSS columns 瀑布流（5/4/3/2 列）。单相册页 `/album/<id>/` 与 `BounceCards` **已删除**。
- **新建相册入口（2026-11-24）**：管理菜单 `data-manage-action="new-album"` → 派发 `album:new` → `EditorRoot` 调 `albumUi.openNewAlbum()` → `AlbumDrawer` 的 `new` 模式写 `src/content/相册/<id>.json`（`writeFile` 不带 sha = 新建；带 sha = 更新）。`id` 由 `sanitizeAlbumId` 限成 ASCII（中文清成空串后拦下提示，**不做拼音猜测**），`localFolder` 恒等于 `id`，照片落 `public/assets/images/albums/<id>/`。保存前先 `readFile` 探重名。**照片墙（全部照片平铺）与相册筛选条不受影响**，新相册只是筛选条上多一枚名字；建完要等 Actions 重建才可见。
- 本地目录扫描器在 `src/utils/local-album.ts`：忽略隐藏文件、符号链接和非图片文件，稳定排序并编码 URL；拒绝绝对路径和 `..` 越界。测试命令 `pnpm test:album`。
- **顶部筛选条**：搜索 + 计数 + 清空（第 1 行）、相册名（第 2 行，选中 = 主题色 + 2px 下划线）。
  **按要求不吸顶**（position: static）。标签行已按要求删除，只留相册名。
- 照片卡片可显示简短描述；单张照片支持独立 `caption`、`tags`、`takenAt`，灯箱显示日期、描述和标签，描述便签可拖动。
- 灯箱是页内自研的（跨照片切换、键盘左右/Esc、触摸滑动）；照片卡片支持鼠标/触摸拖动，方向键也可移动。
- **灯箱尺寸与配色（2026-11-07）**：对话框用 `position: fixed; inset: 0` 撑满视口，**不要改回 `100vw/100dvh`**（会把页面滚动条宽度算进来，遮罩整体右移、关闭钮被切）；照片区是 `grid-template-rows: minmax(0, 1fr)` 的居中栅格，`max-height: 100%` 才有效，否则长截图会按原尺寸撑开被裁。遮罩底色画在 `.album-lightbox` 自身并用主题变量（浅色近白磨砂 / 暗色烟灰），`::backdrop` 只负责补滚动条那道缝，**不要再写死深色 rgba**。灯箱打开时 `html:has(.album-lightbox[open]) { overflow: hidden }` 锁滚动；手机端便签在底部通栏，切换按钮必须保持垂直居中，否则被便签盖住点不到。
- 相册交互控制器位于 `src/utils/album-gallery-controller.ts`，通过 `AbortController` 清理事件，并在 `swup:content:replaced` 后重新挂载；新增筛选按钮必须使用 `data-album-filter-id`，不能与照片卡片的 `data-album-id` 混用。
- 旧博客相册已迁移 5 张照片，数据见 `src/content/相册/old-jojo-gallery.json`，资源位于 `public/assets/images/albums/old-jojo-gallery/`。
- 设计记录见 `docs/superpowers/specs/2026-11-06-draggable-album-design.md`。
- ⚠️ 改完 `.astro` 样式在 dev 看不到效果 = Vite 样式模块缓存（见 §5.10 末尾那条），重写文件即可；
  真假以 `pnpm build` 产物为准。
- 布局：`album-list` 已在 `NO_SIDEBAR_PAGE_TYPES` 里，宽度 4/5 与 sticky 无关的规则写在
  `no-sidebar-pages.css` 的 album 段。

### 5.11 影视与游戏页（/movies-games/）左栏筛选（2026-09-30）

页面自包含在 `src/pages/movies-games/index.astro`（数据来自 bangumi 集合里 anime/game/real 三类，78 条），布局 CSS 追加在 `src/styles/features/movies-games.css` 末尾。

- **左栏六块**（sticky，顺序站长指定）：搜索 → 观看日期（月历，按条目的 `published`）→ 排序（日期↑↓ / 评分↑↓）→ 类型（原页面上方那排 tab）→ 观看状态（原那排筛选）→ 标签（条目 `tags` 的并集）。排序/类型/观看状态**默认收起**（details），观看日期与标签默认展开。
- **全部纯前端**：不命中加 `.mg-item.is-hide` 隐藏；排序按顺序重新 append 回网格。数据属性是契约：`data-type` / `data-status` / `data-tags` / `data-date` / `data-month` / `data-score` / `data-search`。
- **移动端**（≤768px）：左栏整块收进右下角按钮（`[data-mg-tools]` 六个按钮），与动态页 /moments/ 完全同一套行为（浮岛在时不显示、浮岛收起时与 FloatingDock 同列出现、点谁弹谁）。本页手机档还额外藏掉了 FloatingDock 的「展开」按钮与展开列（会和这排按钮叠在一起）。
- ⚠️ **类名撞车（踩过）**：左栏标签块最初也叫 `.mg-tags` / `.mg-tag`，和**卡片封面上的标签胶囊同名**，把卡片胶囊覆盖成透明底 + 深色字，压在封面上等于没字。已把左栏那组规则限定到 `.mg-side` 前缀下。加组件前先搜类名是否被卡片占用（卡片用的是 `.mg-card` / `.mg-cover` / `.mg-img` / `.mg-gradient` / `.mg-status` / `.mg-score` / `.mg-info` / `.mg-title` / `.mg-tags` / `.mg-tag` / `.mg-overlay` / `.mg-comment`）。
- **卡片圆角只改 `.mg-card`**（0.75rem），**不要动全局 `--radius-large`**（它是 0，全站其它卡片靠它保持直角）。
- 本页在 `NO_SIDEBAR_PAGE_TYPES` 里（左右小组件全去掉），整页宽度 4/5 与左栏 sticky 的 `overflow: clip` 都写在 `src/styles/features/no-sidebar-pages.css` 的 movies-games 段。

### 5.10 导航页（/projects/）左栏 + 搜索 + 卡片动效（2026-09-30，参照 kulayu.com）

页面自包含在 `src/pages/projects.astro`（markup + `<style>` + head 槽内联脚本），只有宽度与 sticky 前提两条规则在 `src/styles/features/no-sidebar-pages.css` 的 projects 段。

- **结构**：`.nav-layout` 两栏 = 左栏 13rem 分类列表（`.nav-side`，`position: sticky; top: 5.5rem`，内容含「全部」+ 各分类，带条数）+ 右侧 `.nav-main`（搜索条 + 各分类 `.nav-section` + `.nav-grid` 卡片）。≤1023px 左栏变顶部横向可滑胶囊条。
- **标题行**（对齐参考站）：`[分类图标] 分类名 · 条数 ｜（2.5px 竖条） 子标签… “标语”`。子标签＝该分类里条目 `tags` 的并集（个数多的靠前，其次按名称），点谁按谁筛该分区的卡片，默认「全部」；当前标签背后是那道斜切渐变（`skew` -15° + 主题色 22% 的透明渐变，抄参考站 `.term-slider`）。**一个分类里一条标签都没填时，这排完全不渲染**。右侧标语取 `CATEGORY_META` 的 `tagline`（17 个分类已写全，留空则不显示），引号由 CSS `::before/::after` 加（主题色衬线引号，文案里不写引号），靠 `margin-left: auto` 推到右边 —— **中间那条横线已按要求删除**，别再往标题行加分隔线。
  - ⚠️ **标题与条数必须 `white-space: nowrap` + `flex: 0 0 auto`**（`flex: none`）：窄屏标签多的时候，它们会被那排子标签挤成两行（站长 2026-09-30 报过）。要挤就让子标签横向滚动。
- **标签数据**：条目 frontmatter 的 `tags`（可选字符串数组，schema 与 `.pages.yml` 都已加，后台可直接填）。加标签 → 导航页该分类标题行自动出现子标签，不用改代码。2026-09-30 已给全部 50 条按类型打好标签（每分类 1–6 个）。
- **悬浮看完整信息**：卡片描述只占一行（省略号），悬浮/聚焦时由**一个共用浮层** `.nav-tip`（`#nav-tip`，深色 = `--deep-text`/`--page-bg` 反色）展示**完整描述 + 域名**，带指向卡片中心的小三角。定位是 JS 算的（`bindTip`）：贴住视口左右边界、下方放不下翻到上方、滚动/移开/失焦收起。**别改成 CSS 伪元素**——卡片在网格里的位置不定，纯 CSS 会被视口边缘裁掉。触屏（`@media (hover: none)`）没有悬浮，卡片描述改成两行兜底。
- **分类与卡片的契约**（改结构/改搜索时别弄丢）：左栏按钮 `[data-nav-cat="<分类名|all>"]`、分区容器 `[data-nav-section="<分类名>"]`、标签组 `[data-nav-tabs="<分类名>"]` + 按钮 `[data-nav-tag="<标签|空串=全部>"]`、卡片 `.nav-card` + `data-name` / `data-desc` / `data-host` / `data-tags`、hash 前缀 `#nav-`。
- **筛选是纯前端**（150ms 防抖，搜索匹配名称/描述/域名）：52 条链接本来就整页渲染，不发请求；搜索与标签是**与**关系，整段一个都不剩就隐藏该段，无命中给空态 + 清空按钮；有查询时**自动切到「全部」**（搜的是整站收藏而不是当前分类）。`CATEGORY_META` 同时决定了左栏与分区的先后 —— **新增分类必须登记**，漏登记的会带默认图标掉到末尾（`AI` / `开发者工具` / `开发者服务平台` 就漏过一次）。
- **图标跳动效**：`.nav-card:hover .nav-card__icon` 播一次 1.2s 的 `nav-icon-jumps`（下压 → 起跳带 5° 旋转 → 落地 → 回弹，关键帧原样抄自参考站 `.jumps`）。动画挂在**图标外层容器**上，`<img>` 图标与字体图标才都能跳；`prefers-reduced-motion` 下关掉。
- ⚠️ **sticky 前提（本项目第三次踩）**：`#main-content-wrapper` 和页面外层卡片都是 `overflow: hidden`，会变成「滚动容器」而自身不滚 → 左栏 sticky 完全失效。本页把 `#main-content-wrapper` 换成 `overflow: clip`（写在 `no-sidebar-pages.css` 的 projects 段），页面外层卡片用 Tailwind 的 `overflow-clip`。
- 本页图标一律 `is:inline`（见 §5.9 那条 sprite 丢符号）。
- **整页宽度**：站长要求「占 4/5」→ `no-sidebar-pages.css` 里逐页一条：≥768px `max-width: 100%`、≥1280px `max-width: 80vw`（用 vw 不用 %，% 会按上一级容器算、实际只有 70%）。
- ⚠️ **dev 改动不生效先怀疑 Vite 样式缓存**：改完 `projects.astro` 后如果页面样式还是旧的（markup 新、CSS 旧），直接请求 `/src/pages/projects.astro?astro&type=style&index=0&lang.css` 看内容，必要时重写一遍文件（更新 mtime）让它重新编译。

### 5.23 文章右侧目录面板（2026-11-06，同步参考站最新版）

- **三件套**：`src/components/layout/ArticleTocPanel.astro`（结构与站点统计）+ `src/utils/article-toc-panel-controller.ts`（目录树、阅读轨迹、折叠、思维导图与模式切换）+ `src/styles/components/article-toc-panel.css`（宽屏布局和动效）。标题树数据由 `src/utils/article-toc-tree.ts` 采集，禁止在组件里再写一套。
- **只在文章详情页渲染**：`MainGridLayout.astro` 检测 `postSlug` 后挂载，相关文章数据由 `src/pages/posts/[...slug].astro` 计算一次并同时给右侧面板和正文底部复用。
- **本站适配不可被源项目覆盖**：正文卡宽 63rem，目录显示门槛为 `101rem`，定位基准为 `left: calc(50% + 31.5rem + var(--space-4))`；强调色使用本站青色浅／深色变量，统计背景取 `homeConfig.hero.backgroundImage`，分享开关仍是 `siteConfig.sharePoster`。
- **Swup 生命周期是单例**：组件脚本只调用 `installArticleTocPanelRuntime()`；运行时通过 `window.__articleTocPanelRuntimeReady` 保证全局初始化、解密和分享监听器只安装一次，`swup:content:replaced` 后只重建当前控制器。禁止把 `document.addEventListener(...)` 直接重新塞回组件脚本，否则每次换文章都会累积监听器。
- **不移植参考站专属能力**：当前项目没有 `llm-wiki`、`postShare` 和参考站的 `swup-lifecycle` 工具，目录同步时不要为了文件逐行一致引入这些系统；分享继续使用系统分享，失败时退化为复制链接，用户主动取消分享不触发复制。
- **fixed 元素的过渡约束**：目录面板祖先不能获得 `transform` / `filter`，否则 fixed 定位和纸飞机轨迹会漂移；`src/styles/transitions/swup.css` 已通过 `:has(.article-toc-panel)` 让文章页退化为纯透明度过渡，禁止删除。

### 5.24 Tab 呼出导航轮盘（2026-11-07 从旧博客移植）

按住 <kbd>Tab</kbd> 在鼠标处弹出 12 项径向导航，移鼠标吸附最近项，松开跳转、<kbd>Esc</kbd> 取消。移植自旧 Next.js 博客的 `tab-radial-menu.tsx`。

- **四件套**：组件 `src/components/features/TabRadialMenu.svelte`、配置 `src/config/tabRadialMenuConfig.ts`、类型 `src/types/config.ts` 的 `TabRadialMenuConfig` / `TabRadialMenuItem`、挂载点 `src/layouts/Layout.astro`（`<SearchModal>` 之后，`client:idle`）。
- **挂 `#swup-container` 之外**：全局单例，跨导航不重建；当前页高亮靠监听 `document` 的 `astro:page-load` 重读 `pathname`，同时把残留的打开态收掉。别搬进 Swup 容器，否则每次换页都要重绑一套全局键盘监听。
- **图标必须走 `lucide-svelte`**：Svelte 组件里用不了 astro-icon，配置的 `icon` 是自定的语义键（`home`/`posts`/…），映射表在组件的 `ICONS` 常量里，加新图标两处一起改。
- ⚠️ **Tab 是无障碍焦点键，拦截必须留后门**，这三条是相对旧站的改良，别为了「和旧站一致」改回去：
  - `ignoreEditable: true` —— `INPUT` / `TEXTAREA` / `SELECT` / `contenteditable` 内放行 Tab，否则搜索框、评论框、留言板里没法切到下一个字段（旧站一律 preventDefault，这些地方等于残废）。
  - **Shift+Tab 与 Ctrl/Alt/Cmd+Tab 放行** —— 反向前进不该被当成呼出，抢过来会让用户莫名跳页。
  - **触屏不启用** —— 用 `matchMedia("(hover: hover) and (pointer: fine)")` 判定，命中不上连键盘监听都不绑（手机上既没 Tab 也没 mousemove）。
- 其余键盘细节沿用旧站：`keydown` 用 **capture** 阶段拦截（输入框抢不走）、`e.repeat` 忽略（按住不松会连发）、`window.blur` 收掉、`keyup` 时才真正跳转。
- **动效是纯 CSS**（`transform` + 逐项 `--i` 的 `transition-delay`），没为本功能引入 motion / GSAP。打开时从圆心 `translate` 到目标位并 `scale`，关闭按 `--trm-last` 反序收拢；`prefers-reduced-motion` 下降级为直接就位。
- **几何自适应**：基准半径 **176**（不是旧站的 140 —— 12 项在 140 下弧长只有 73px，而按钮就有 64px，标签会跟相邻按钮叠在一起，实测截图确认过），实际取 `min(176, max(96, min(vw,vh)/2 - 88))`；圆心被钳制在视口内（`padX = r+56`、`padY = r+76`），窗口小到放不下就居中。圆心 30px 死区内不选中，留给中心玻璃圆。**改菜单项数量时要同步复核这个半径**。
- **配色**：遮罩 `rgb(0 0 0 / 0.5)` + `backdrop-filter: blur(2px)`（旧站是 0.30 无模糊；本站页面多铺背景图 / 画布，0.30 压不住）。压在遮罩上的文字一律用组件内局部变量 `--trm-ghost*`（浅色），**不能套 `--deep-text`** —— 它在暗色主题下会变白，压到黑遮罩上等于消失。选中项用 `--navbar-highlight-bg` / `--navbar-highlight-text`（与导航栏当前项同一套反色语言），当前页只加一道 `--deep-text` 描边。
- ⚠️ **暗色下按钮底要单独提亮**：`--page-bg` 暗色只有 `oklch(0.08)`，和压暗后的背景几乎同色，`:global(:root.dark) .trm__tile` 把它提到 `--btn-card-bg-active`（暗色 0.20）才分得出来。
- 层级 `z-index: 1100`（高于 `--z-toast` 的 1080）。

### 5.25 「更新日志」从「开心」移到「关于」下（2026-11-26）

- **现状**：「关于」下拉 = 关于 / 友链 / 赞助 / 更新日志（`src/config/navBarConfig.ts:159`，按 `siteConfig.pages.changelog` 开关追加）；「开心」下拉不再含更新日志，只剩书架 / 影视与游戏 / 足迹 / 技能。
- **两份硬编码依旧要一起改**：桌面 `navBarConfig.ts` 的 `recordChildren` 与「关于」`children`；移动端 `src/components/layout/MobileMenuSheet.astro` 的 `groups`（手写静态列表，**不从 navBarConfig 读**，本次同步改了「开心」组与「关于」组两处）。
- **「开心」默认跳转兜底已换**：`/books/` → `/movies-games/` → **`/life/places/`**（原为 `/changelog/`；更新日志搬走后不能再指向不在这栏里的页面）。
- 页脚 `src/config/footerConfig.ts:58` 仍保留更新日志入口，与导航分组无关，不要跟着删。

### 5.26 首页欢迎弹窗（2026-11-26 新增）

- **组成**：`src/components/features/HomeWelcomeToast.astro`（弹窗本体）+ `src/config/visitorLocationConfig.ts`（接口与时长），桌面实例在 `src/pages/[...page].astro` 挂载，手机实例由 `HomeMobile.astro` 放在对话框内，按 ≤768px 匹配只激活一份，其余页面不渲染 —— 定位是「首页见面礼」，不是全局 toast。
- **地域来源**：浏览器直连 `https://v2.xxapi.cn/api/ip`（国内 IP 库，到区县，已开 CORS）。本站是静态托管、没有服务端，**请求由访客浏览器发出，本站不接收也不存储 IP**。接口返回 `data.address` 形如「中国湖北省襄阳市谷城县」。
- ⚠️ **桌面固定定位实例必须挂在 `.home-page` 之外**（与它同级、同在 `#content-wrapper` 内）：首页 hero 的位移动画会让祖先带上 transform，`position: fixed` 元素会改以该容器为包含块，弹窗就不是固定在视口右下角了。这与 `styles/transitions/swup.css` 里「首页转场退化成纯 opacity」是同一个坑的两种表现。
- **Swup 兼容靠自定义元素**：用 `<home-welcome-toast>` + `customElements.define`（`customElements.get` 守卫）。定义全局只执行一次，Swup 换页插入的新节点会自动 upgrade 并触发 `connectedCallback`，所以**不需要** `window.__xxx` 守卫，也**不要**改成 `document.addEventListener("swup:content:replaced")` 那一套 —— 实测「列表页 → 点 logo 回首页」能正常弹出。
- **参数全走 data-\***：`data-site-title / location-url / timeout / delay / visible / session-key`。脚本**不 import** `siteConfig` 或配置对象，避免把整个配置打进客户端包；改行为只改 frontmatter 的传值。
- **行为约定**：`sessionStorage` 键 `jojostar_welcome_seen_v1`，同一次会话只弹一次（先写标记再延时，防止来回切首页重复弹）；延迟 900ms 出现；桌面 7 秒自动收起、右上角可关，手机为对话框上方的小圆角气泡，一句时段问候、4.8 秒淡出，关闭热区 44px，不查询地域；桌面请求 3.5 秒超时，失败/被拦截一律退回「很高兴在这里遇见你。」。
- **样式只用令牌**（`--float-panel-bg` / `--border` / `--deep-text` / `--content-meta` / `--primary` / `--z-toast`），不写死颜色，所以亮色两套（classic / warm）与暗色自动跟随；手机气泡继承对话框的 `--dialogue-*` 配色，用绝对定位锚在对话框上方，对话框预留上方空间以免覆盖简介与缎带名牌，并适配 `prefers-reduced-motion`。
- **文案不进制 i18n**：时段问候与句式都带运行时插值（时辰、站名、区县地址），`i18n()` 没有插值能力，放组件顶部常量（`GREETING_STEPS` / `FALLBACK_MESSAGE`）更直接。**这不是漏翻**，别再去 `zh_CN.ts` 补键。

### 5.27 更新日志类型颜色（2026-11-26）

- **四类日志各一色**：`feature` 绿 `#1d9e75` / `improvement` 蓝 `#2f7fd4` / `fix` 红 `#e24b4a` / `removal` 灰蓝 `#64748b`；暗色统一提亮一档（`#34d399` / `#60a5fa` / `#f87171` / `#94a3b8`）。改色板只动 `src/styles/components/about-changelog.css:229` 那组 `.changelog-card[data-type="…"]`。
- ⚠️ **选择器必须用 `content.config.ts` 的真实枚举值**（`feature|improvement|fix|removal`，第 273 行）。这里踩过坑：2026-11-26 之前写的是 `feat / style / refactor / chore`（照 commit 类型的习惯写的），只有 `fix` 撞上，所以界面上只有「问题修复」变色、另外三类永远是默认灰，看起来像「没做颜色区分」。
- **卡片与详情弹窗共用 `--changelog-type-color` 一个变量**：卡片由 `data-type` 赋值、`::before` 色点与文字颜色都取它，弹窗 `data-type` 由 `openDialog` 从卡片 `dataset.type` 拷过来，所以两处永远同步，别再给弹窗另写一套字面色值。

---

## 6. 配置系统

28 个配置文件，通过 `src/config/index.ts` barrel export（30 个具名导出）。

### 核心配置

| 配置文件 | 导出名 | 用途 |
|----------|--------|------|
| `siteConfig.ts` | `siteConfig` | 标题、URL、语言、主题色、页面开关、分析、图片优化 |
| `profileConfig.ts` | `profileConfig` | 个人信息：头像、昵称、职业、简介 |
| `navBarConfig.ts` | `navBarConfig`, `navBarSearchConfig`, `navCategoryConfig` | 导航栏链接（根据页面开关动态生成）；`navCategoryConfig` 控制「分类」下拉的计数与排除项 |
| `sidebarConfig.ts` | `sidebarLayoutConfig` | 侧栏布局：左/右/双侧栏、组件列表 |
| `commentConfig.ts` | `commentConfig` | 评论系统选择（Waline/Twikoo/Giscus/Disqus/Artalk） |
| `musicConfig.ts` | `musicPlayerConfig` | 音乐播放器：Meting API 或本地播放列表 |
| `backgroundWallpaper.ts` | `backgroundWallpaper` | 背景图配置（当前 mode: "none"，不渲染 banner） |
| `homePortfolioShutterConfig.ts` | `homePortfolioShutterConfig` | 首页作品集百叶窗配置 |
| `homeConfig.ts` | `homeConfig` | 首页配置（2026 新增，文档曾遗漏） |

评论、留言板和文章浏览量当前统一使用 Waline：`commentConfig.type = "waline"`，服务地址只从 `PUBLIC_WALINE_SERVER` 读取。聊天式留言板唯一公开入口与数据频道均为 `/life/guestbook/`，旧 `/guestbook/` 只做 301 跳转；频道常量在 `src/utils/guestbook-route.ts`，禁止重新写死成另一条路径。生产环境在 GitHub Actions Secret 中配置服务地址；Waline 独立部署到 Vercel + Neon，服务端启用 `COMMENT_AUDIT=true`，部署步骤见 `docs/deploy-github-pages.md` 第四节。禁止在仓库中硬编码 Waline 地址、数据库连接或管理员凭据。

**⚠️ 前端请求必须有超时（2026-11-08 踩过）**：Waline 挂在 `*.vercel.app` 上，国内直连时 DNS 被污染、TCP 被静默丢包，而 `fetch` 本身没有超时 —— 请求会一直 pending，页面永久停在骨架屏上，既不显示内容也不报错，用户只会说「一直卡住打不开」。`GuestbookChat.svelte` 的 `createRequestGuard` 给每次请求 15 秒超时，并区分「超时」和「外部取消」两种 `AbortSignal`：超时抛 `GuestbookLocalizedError`（文案会原样显示），主动取消仍静默返回。同时 `fetchAllMessages` 的失败重试只在「已经成功取到过数据」时才做页区间对半拆 —— 否则一次连不上最多放大成 127 次串行请求，整轮还有 `MAX_SPLIT_REQUESTS` 上限。新增任何调用 Waline 的地方都要套这个 guard；抛出本地化提示时用 `GuestbookLocalizedError`，不要用 `new Error(i18n(...))`（会被 `getGuestbookErrorMessage` 的正则改写成「留言服务暂时不可用」，配置类错误就看不出来了）。**给国内访问找出路（Cloudflare Worker 反代 / Vercel 绑自定义域名 / 迁出 Vercel 三条路线的取舍与完整步骤）见 `docs/deploy-waline-cn-access.md`** —— 推荐 Worker 反代：`jojocode.cn` 本来就走 Cloudflare 代理，加一个子域名不碰 Vercel 配置，也就绕开了 CF 橙云导致证书续期失败的坑。

### 其他配置

`adConfig`, `announcementConfig`, `circleConfig`, `coverImageConfig`, `expressiveCodeConfig`, `fontConfig`, `footerConfig`, `friendsConfig`, `guestbookConfig`, `licenseConfig`, `momentConfig`(动态评论配置), `pioConfig`(Live2D/Spine), `relationshipConfig`, `sakuraConfig`, `skillsConfig`, `sponsorConfig`, `ttsConfig`(文章朗读), `visitorLocationConfig`(首页欢迎弹窗的归属地接口与时长，见 §5.26)

> **代码块语言别名（在 `astro.config.mjs`，不在 src/config）**：Shiki 没有 `mysql` 语法（只有 `sql`），所以 `expressiveCode({ shiki: { langAlias: { mysql: "sql" } } })` 把 ` ```mysql ` 映射到 SQL 高亮。没有这条映射时，构建会刷 `astro-expressive-code` 的 "language could not be found" 警告并把代码块降级成纯文本。新增其它别名（如 `vue3` → `vue`）同样加在这里。

### 外部配置（直接导入，不经 barrel）

仅剩 `externalBangumiConfig`（供 bangumi / movies-games 页面使用）。其余 `externalFriendsConfig` 等 4 个已随 fc8599f 删除。

---

## 7. i18n 界面文案

**手机首页对话（2026-12-13）**。手机端从 `homeConfig.hero.dialogue.mobileLines` 读 40 句连续的米塔小屋对白，未配置时回退到 `lines`。桌面使用 `speakers.host`。左上角使用 `HomeMita.astro` 矢量头像，台词可配 `{ text, mood, hat? }`，兼容纯字符串。`data-mood` 决定九种表情（疑惑时显示问号、坏笑时显示虎牙），`hat: true` 通过 `data-hat` 在捉迷藏的五句台词中切换猫耳帽，减少动态时禁用眨眼和说话动效，右上角「···」与风景选择共用弹出菜单逻辑，提供自动播放、暂停、分享和收起。点正文随时换句，收起后点站长头像展开。`home-mobile-dialogue.ts` 按字素排版，`home-mobile.css` 在入场时逐字下落回弹，标点延长停顿，末字落稳后才开始自动播放倒计时。减少动态时整句显示，离页清理计时器和监听。最新更新使用 `HomeBookScene.astro` 的四幅海湾插画（灯塔、列车、木屋、风车），`HomeMobile.astro` 通过原生滚动吸附横向翻阅，书封与书脊均链接文章，标题旁链接归档。`initShelf` 以书架滚动区为根节点，观察封面可见比例并隐藏同一篇的书脊，离页或切断点时释放观察器。手机底栏由 `MobileDock.astro` 和 `mobile-dock.css` 提供，恢复五键胶囊，依次为首页、搜索、圆形菜单、主题、返回。首页按钮在本站首页回到页首，其他页面走普通首页链接。小屋快捷行用音符和暂停图标表示音乐状态，随 `musicPlayerConfig.showInNavbar` 开关显示，调用 `window.__fireflyMusic`，通过 `fm:init`、`fm:track`、`fm:play-state`、`fm:error` 同步。首次点按可等待歌单，再点取消，歌单为空时显式调用 `init(true)` 重试。`MusicManager.astro` 监听原生 playing 和 pause 以接收系统媒体控制。

日常玻璃球使用 47 个 `pixelDay*` 中文文案键，与枚举同步维护；25 个动作名称用于屏幕阅读器，页面不恢复下方信息面板。

> **2026-10-20 起只有一种语言（简体中文）**。主题原本带 en / zh_CN / zh_TW / ja / ru 五份，
> 但本站 `SITE_LANG` 写死 zh_CN、也没有语言切换入口，另外 4 份从来没显示过，却整份打进客户端包
> （`dist/_astro/translation.*.js` 从 104KB 降到约 20KB）。四份已被删除，需要时从 git 历史取回。
> `siteConfig.lang` 的类型也收窄成 `"zh_CN"`（填别的值 `astro check` 会报错）。

### 结构

```
src/i18n/
├── i18nKey.ts       # 692 个翻译键枚举，含手机菜单的 13 个 menu* 键与首页风景的 4 个 homeSky* 键
├── translation.ts   # 唯一的文案入口：i18n(key) 直接查 zh_CN 表
└── languages/
    └── zh_CN.ts     # 全部中文文案
```

### 使用

```typescript
import I18nKey from "@/i18n/i18nKey";
import { i18n } from "@/i18n/translation";
// 使用
{i18n(I18nKey.someKey)}
```

### 硬性规则

- 新增文案：**在 `i18nKey.ts` 加枚举 + 在 `zh_CN.ts` 加一条**，两处都要有（`Translation` 类型会强制）。
  取不到翻译时 `i18n()` 退回键名本身，方便定位漏翻。
- **语言不止影响按钮文字**：`siteConfig.lang` 还决定日期/月份格式（`date-utils.ts` 的 locale 映射）、
  `<html lang>`、结构化数据 `inLanguage`、日历组件。改语言要连着看这几处。
- 别再往 `languages/` 里加别的语言文件 —— 除非同时重建 `translation.ts` 的 `map` 与回退链。

---

## 8. 事件监听器规范（关键）

### 8.1 必须清理的场景

| 场景 | 清理方式 |
|------|---------|
| Svelte `onMount` 中的 `addEventListener` | 返回清理函数 |
| Swup 容器内组件的事件 | `AbortController`，导航时 abort |
| `setInterval` | cleanup 中 `clearInterval` |
| `requestAnimationFrame` 循环 | cleanup 中 `cancelAnimationFrame` |
| `MutationObserver` / `ResizeObserver` | cleanup 中 `disconnect()` |

### 8.2 AbortController 模式

```typescript
let abortCtrl: AbortController | null = null;

function bindEvents() {
    if (abortCtrl) abortCtrl.abort();
    abortCtrl = new AbortController();
    const signal = abortCtrl.signal;
    document.addEventListener("click", handler, { signal });
    window.addEventListener("resize", handler, { signal });
}

document.addEventListener("swup:content:replaced", bindEvents);
```

### 8.3 禁止的模式

```javascript
// ❌ 匿名函数监听器（无法移除）
window.addEventListener("scroll", () => { ... });

// ❌ inline script 中注册监听器但不清理
<script is:inline>
window.addEventListener("resize", handleResize); // 永远不移除
</script>

// ❌ Swup 钩子重复注册无 guard
window.swup.hooks.on("content:replace", myHandler); // 每次导航都注册新的
```

---

## 9. 单例与 Guard 变量

### 9.1 全局单例模式

跨 Swup 导航持久化的功能必须使用 `window.__xxx` guard：

```javascript
<script is:inline data-swup-ignore-script>
(function() {
    if (window.__fireflyMusic) return;  // 单例 guard
    // ... 初始化 ...
    window.__fireflyMusic = { /* API */ };
})();
</script>
```

### 9.2 已注册的 Guard 变量

| Guard | 功能 | 文件 |
|-------|------|------|
| `window.__fireflyMusic` | 音乐管理器单例 | MusicManager.astro |
| `window.__fireflyPageLoader` | 页面加载器单例 | page-loader-controller.js |
| `window.__fireflySearchModalController` | 搜索模态框控制器 | search-modal-controller.ts |
| `window.__backToTopInited` | 返回顶部按钮 guard | BackToTop.astro |
| `window.__typewriterHooksBound` | 打字机 Swup 钩子 guard | TypewriterText.astro |
| `window.__fireflySakuraInited` | 樱花特效 guard | SakuraEffect.astro |

### 9.3 禁止的模式

```javascript
// ❌ 每次 Swup 导航都创建新实例
document.addEventListener("DOMContentLoaded", () => {
    new BackToTopManager();  // scroll 监听器累积
});

// ✅ guard 防重复
if (!window.__backToTopInited) {
    window.__backToTopInited = true;
    window.addEventListener("scroll", updateVisibility, { passive: true });
}
```

---

## 10. 控制器模块（Layout.astro 分解产物）

Layout.astro 已从 1492 行分解为 591 行 + 8 个独立控制器模块。**修改页面过渡、滚动、布局逻辑时，必须改对应的控制器，禁止回退到 Layout.astro 内联脚本。**

| 模块 | 文件 | 职责 |
|------|------|------|
| Swup 生命周期 | `swup-lifecycle-controller.ts` | 5 个钩子：link:click, content:replace, visit:start, page:view, visit:end |
| 滚动处理 | `scroll-handler.ts` | back-to-top, TOC 可见性, navbar 自动隐藏 |
| 网格布局 | `grid-layout-utils.ts` | `updateMainGridCols()`, `isCurrentPagePost()` |
| 侧边栏 | `sidebar-utils.ts` | `updateSidebarComponentsVisibility()` |
| Banner | `banner-utils.ts` | `calculateBannerHeightExtend()`, `showBanner()` |
| 面板关闭 | `panel-utils.ts` | `setClickOutsideToClose()`, `initPanelCloseHandlers()` |
| 滚动条 | `scrollbar-utils.ts` | `initCustomScrollbar()` — KaTeX 滚动容器 |
| 标签页标题 | `tab-title-controller.ts` | `initTabTitleInteraction()` — visibilitychange |

**初始化顺序**（Layout.astro DOMContentLoaded 中）：
```
initSwupLifecycle → initScrollHandler → initPanelCloseHandlers → initTabTitleInteraction → initPageLoader
```

---

## 11. Swup 生命周期管理（核心）

### 11.1 钩子职责

| 钩子 | 允许做 | 禁止做 |
|------|--------|--------|
| `link:click` | 添加过渡保护类、隐藏 navbar | 切换布局类、修改网格 |
| `visit:start` | 进度条、移动端 banner 动画、特殊页面重载 | 切换 `lg:is-home` |
| `content:replace` | 切换布局类、更新网格、同步侧栏、重初始化组件、派发事件 | 滚动、启动动画 |
| `page:view` | 滚动到顶部、同步主题、触发评论初始化 | 重复 content:replace |
| `visit:end` | 完成进度条、移除过渡保护 | 修改布局 |

### 11.2 硬性规则

```javascript
// ❌ 禁止：setTimeout 延迟派发
setTimeout(() => window.dispatchEvent(new CustomEvent("swup:content:replaced")), 200);
// ✅ 同步派发（content:replace 时 DOM 已完成替换）
window.dispatchEvent(new CustomEvent("swup:content:replaced"));

// ❌ 禁止：smooth scroll
window.scrollTo({ top: 0, behavior: "smooth" });
// ✅ auto 避免过渡抖动
window.scrollTo({ top: 0, behavior: "auto" });

// ❌ 禁止：location.href 强制重载
window.location.href = visit.to.url;
// ✅ Swup 原生重载
visit.abort();
window.swup.loadPage(visit.to.url, { animate: false });

// ❌ 禁止：裸 new URL() 无保护
const toPath = new URL(visit.to.url, window.location.origin).pathname;
// ✅ try-catch 保护
let toPath;
try { toPath = new URL(visit.to.url, window.location.origin).pathname; }
catch { toPath = visit.to.url || ""; }
```

### 11.3 content:replace 错误边界

```javascript
window.swup.hooks.on("content:replace", () => {
    try { syncHomeLayout(); } catch (e) { console.error("[swup]", e); }
    try { updateMainGridCols(); } catch (e) { console.error("[swup]", e); }
    try { updateSidebarComponentsVisibility(); } catch (e) { console.error("[swup]", e); }
    try { initCustomScrollbar(); } catch (e) { console.error("[swup]", e); }
    window.dispatchEvent(new CustomEvent("swup:content:replaced"));
});
```

### 11.4 新增 Swup 功能的方式

**禁止**在 `swup-lifecycle-controller.ts` 中添加代码。使用事件自注册：

```typescript
// src/utils/my-feature.ts
export function initMyFeature() {
    // ⚠️ 必须用 window，不能用 document（见下方说明）
    window.addEventListener("swup:content:replaced", () => {
        // Swup 导航后重新初始化
    });
}
// Layout.astro DOMContentLoaded 中调用一次即可
```

- ⚠️ **必须监听 `window`**（2026-10-20 归档页踩到）：事件由 `swup-lifecycle-controller.ts` 里的 `window.dispatchEvent(new CustomEvent("swup:content:replaced"))` 派发，**派发目标是 window**，事件传播路径里不包含 `document` —— 写成 `document.addEventListener` 会**永远收不到**（不报错、无告警）。
  症状是「首次进入正常、切到别的页再回来就坏了」：只有首屏 SSR 或完整刷新才会初始化。归档页的表现是面包屑/筛选胶囊/全部收起整块消失。
- 现存若干组件（`Bookshelf`、`bangumi/FilterControls`、`TabNav`、`ChangelogGraph`、`PostDirectoryList` 等）里仍写着 `document.addEventListener("swup:content:replaced")`，如果发现这些页面「换页回来功能失效」，先怀疑这一处，改成 `window` 即可。

### 11.5 切页性能：进度条与样式预取（2026-09-29）

- **进度条**（`src/utils/progress-bar.ts`）：**必须用 WAAPI**（`element.animate()` + `transform: scaleX` / `opacity`），不要改回「切类名 + `@keyframes` + 用 `width` 做动画」。后者每次重启动画都得 `void el.offsetWidth` **强制同步重排**，而那正是切页最忙的时刻，长文章上会同步重算整棵布局树（站长反馈的切页卡顿就是这个）。收尾也只用一条带 offset 的关键帧，别再引入两层 `setTimeout` 摘类名。`swup.css` 里的 `#progress-bar` 只保留基础样式。
- **CSS 预取**（`src/utils/swup-css-prefetch.ts`）：按页拆包后 SwupHeadPlugin 会等新样式表下载完才播入场动画，本模块监听 `page:preload`、把目标页 HTML 里的样式表以 `media="print"` 插进当前文档提前进缓存。⚠️ 两个坑：① `window.swup` 先创建、插件随后才挂上去，**不能用同步判断 `swup.preload`**（会静默跳过整个安装），要等 `swup:enable` / `swup:any` + 几帧轮询兜底；② v3 版 preload 插件的参数是 `args.html`（旧版是 `args.page.html`），两种都要兼容。
- ⚠️ **dev 下看不到预取效果是正常的**：CSS 按页拆包是构建期行为，dev 下只有字体外链（会被同源过滤跳过）。要验证得 `pnpm build` + `astro preview`。

---

## 12. PageLoader 集成规范

### 12.1 行为（当前状态：加载动画已关闭）

- **所有情况**：立即隐藏（`PageLoader.astro` 默认 `hidden` + `page-loader--hidden`，`page-loader-controller.js` 立即派发 `LOADER_HIDDEN_EVENT`）
- **恢复加载动画**：将 `PageLoader.astro` 的 class 改回 `page-loader page-loader--visible`，移除 `hidden` 属性，恢复 `page-loader-controller.js` 中的条件逻辑。注意：2026-08 死代码清理已删除 `return controller` 后的 `bindSwup`（Swup 钩子绑定显示动画）及辅助函数 `isHomeUrl`/`getVisitUrl`/`isInternalPageVisit`/`isMobile`，恢复动画时需一并重写这些逻辑

### 12.2 关键：LOADER_HIDDEN_EVENT 必须派发

`HomeHero.astro` 在 `await waitForPageLoaderHidden()` 后才启动 GSAP 动画。如果立即隐藏时不派发事件，动画永远不运行，首页内容 `opacity: 0` 不可见。

```javascript
// 立即隐藏时必须派发（当前所有情况都走此路径）
loader.hidden = true;
loader.classList.add("page-loader--hidden");
loader.classList.remove("page-loader--visible");
documentRef.documentElement.classList.remove("is-page-loading");
documentRef.body?.removeAttribute("aria-busy");
dispatchDomEvent(documentRef, LOADER_HIDDEN_EVENT, { timestamp: Date.now() });
return controller;
```

### 12.3 禁止

- 在 Layout.astro 中重复注册 PageLoader 的 Swup 钩子
- 在 PageLoader 外部调用 `controller.show()`（由 PageLoader 自己管理生命周期）

---

## 13. 内存泄漏检查清单

每次修改以下组件时必须检查：

| 组件 | 检查项 |
|------|--------|
| SpineModel | `setInterval` 是否在 cleanup 中 `clearInterval`？ |
| Live2DWidget | `resize` 监听器是否先移除再注册？ |
| SakuraEffect | `requestAnimationFrame` 是否在 Swup 导航时停止？ |
| BackToTop | scroll 监听器是否有 `__backToTopInited` guard？ |
| TypewriterText | Swup 钩子是否有 `__typewriterHooksBound` guard？ |
| FancyboxManager | MutationObserver 是否有 5s 超时兜底？动态导入是否有 try-catch？ |
| MusicManager | audio 元素是否用 `data-swup-ignore-script` 防重复？ |

---

## 14. 添加功能的操作清单

### 14.1 添加新页面

1. 创建 `src/pages/myPage.astro`，继承 `MainGridLayout`
2. 可选：`src/styles/pages/myPage.css` + **在该页面前言里 import**（不要加到 `main.css`，见 §4.3）
3. 可选：`src/config/navBarConfig.ts` 添加导航链接
4. 可选：`src/i18n/i18nKey.ts` 加枚举 + `languages/zh_CN.ts` 加文案（只有中文一份）

### 14.2 添加新侧栏组件

1. 创建 `src/components/widget/MyWidget.astro`
2. `src/types/config.ts` 的 `WidgetComponentType` 添加类型
3. `src/components/layout/SideBar.astro` 的 `componentMap` 注册
4. `src/config/sidebarConfig.ts` 添加配置

### 14.3 添加新内容集合

1. `src/content.config.ts` 添加 `defineCollection`
2. 创建 `src/content/myCollection/` 目录
3. 在 `export const collections` 中注册

### 14.4 删除功能

1. `grep -rn "ComponentName" src/` 确认无引用
2. 删除组件文件
3. 移除样式导入（全局的从 `main.css`，页面/组件专属的从引用它的组件前言）
4. 从 `config/index.ts` 移除配置导出
5. 从 `i18nKey.ts` 与 `languages/zh_CN.ts` 移除 i18n 键
6. 从 `types/config.ts` 移除类型
7. 验证：`pnpm dev` 看页面；删功能属大改动，**推送前**跑 `pnpm build` + `pnpm check`（见第 18 节）

### 14.5 万能原则：先参考，后编写（禁止盲猜）

新增/修改任何功能前，**先做参考调研，再动手写代码**：

1. **优先参考本仓库已有的相似功能**（最贴近项目现状，少走弯路）：
   - 评论/留言 → `src/components/features/GuestbookChat.svelte`（就是本仓库读写 Waline 评论数据的最佳范本，别自创调用方式）
   - 组件交互 → 看 `src/components/*` 里已正常工作的 Svelte 组件怎么组织
2. 仓库没有时，**参考官方文档 / 官方示例 / 网上成熟开源项目**，照其写法落地，不要凭印象自由发挥
3. 如果实现过程中反复卡壳排查不出，**回到参考源逐行对照**，找出差异——不要靠猜验证
4. 改完在 `pnpm dev` 下浏览器实测功能；涉及类型/配置/集合等结构性改动时跑 `pnpm check`，**推送前**再跑 `pnpm build`（见第 18 节验证分级）

---

## 15. 反模式清单（禁止）

| 反模式 | 后果 |
|--------|------|
| 将 `enableBanner` 设为 `true` | 非首页出现 35vh 空白 |
| 将 `isBannerMode` 设为 `true` | 渲染 wallpaper-wrapper，破坏无 banner 布局 |
| 移除 PageLoader 的 `LOADER_HIDDEN_EVENT` 派发 | HomeHero 动画不运行，首页不可见 |
| `content:replace` 中 `setTimeout` 延迟派发事件 | Svelte 组件重初始化时序不确定 |
| `page:view` 中 `behavior: "smooth"` | 过渡动画期间页面抖动 |
| Swup 容器内用 `client:load` | 每次导航重新挂载 |
| 新建 Stylus 文件 | 已迁移完毕，统一用 CSS |
| 新增 `!important` | 现有 465 处是历史遗留 |
| 组件外新建 CSS 文件 | 全局样式经 `main.css` 导入；页面/组件专属样式由该组件前言 import（§4.3） |
| `main.css` 中 `@import` 位置错误 | 会破坏样式优先级 |
| 删除 `tokens/colors.css` | 主题系统失效 |
| 修改 `backgroundWallpaper.ts` 的 `mode` | 已移除壁纸切换功能 |
| 删除 `swup-lifecycle-controller.ts` | 所有页面过渡逻辑丢失 |
| 使用 Python 脚本操作/修改文件 | 曾因字符串替换逻辑破坏文件内容，一律用 Node 脚本处理 |
| 页面交互内联脚本放在 Swup 容器（MainGridLayout slot）外 | 从其它页面 SPA 导航进入时脚本不会执行，事件委托/初始化失效（2026-08 笔记本评论按钮教训：脚本必须在容器内，配合 `window.__xxx` guard 防重复注册） | 见 §11.4 |
| dev 下 Astro island hydrate 报 `504 (Outdated Optimize Dep)` | 组件 onMount 永不执行，UI 卡初始状态（如评论"加载中…"、按钮无反应），SSR 输出却正常，极具迷惑性 | 删除 `node_modules/.vite` 后重启 `pnpm dev` |
| 不做参考调研就盲猜写代码 / 排查问题 | 反复试错浪费大量时间（2026-08 评论功能教训） | 见 §14.5「先参考，后编写」 |
| 验收通过后仍过度验证（`pnpm check`/`pnpm build` 通过且浏览器实测关键路径正常后，还继续用多种方式重复验证同一数据链路，如抓网络日志逐请求对比第三方 API） | 大量时间产出零新增价值（2026-08 笔记本评论回复验证教训：UI 已正确显示回复关系即证明 Waline 数据正确，无需再深挖服务端返回结构） | 验收标准达成即停；仅当出现新的错误证据（新报错、行为异常）时才继续排查 |
| 改友链页 `friend-card` 卡片结构/友链 Card 组件，未同步 `hexo-circle-of-friends` 的 `css_rules.yaml` firefly 选择器 | 朋友圈（/circle/）数据停更（2026-08 曾停更 6 天） | 见 §3.4「朋友圈数据链路（强制提醒义务）」 |
| CI 中 Biome 用 `version: latest` 或版本与 package.json 不一致 | 规则漂移导致"本地绿 CI 红"（2026-08 实测：2.3 vs 2.5 的 useAltText 升级为 error） | setup-biome action 不指定 version，自动读取 package.json 版本 |
| 手写 `frontmatter.category` 或用 Obsidian 插件再写 category | 2026-08-20 后分类已改为文件夹即分类（`category-tree.ts`），frontmatter 再写会被忽略且 `.pages.yml` 未声明字段保存时丢弃 | 分类只靠 `src/content/文章/父/子/xxx.md` 建文件夹，勿写 frontmatter |
| 修改博客各功能 frontmatter 字段（`src/content.config.ts` 的 zod schema / `.pages.yml` / 页面 `normalizeImages`/`getGridCols` 等展示逻辑）未同步 AstrBot 插件 `plug-in/AstrBot/AstrBot BlogWriter` 的 `build_*_md` 生成逻辑 | 插件写入的旧格式导致页面 `images` 为空、归档卡片/灯箱不显示或 zod 校验失败（如 2026-09-27 笔记从正文 `![](url)` 改为 `images` 数组，前端已用 `images` 宫格展示） | 凡改动 moments/bangumi/笔记本/album/daohang 等集合的字段名、类型或渲染约定，必须立即检查并同步更新插件的 `blog_writer_core.py:build_*_md` 与 `tests/test_core.py`，并提醒站长同步发布插件新版本 |
| 把 API Key / Token / 密码硬编码进任何被 git 跟踪的文件（scripts/、注释、markdown 都算），或轻信注释里"会被 .gitignore 保护"的声明而不实测 | 公开仓库全历史可读，GitGuardian 告警、密钥被扫描器批量收割滥用（2026-08-30 GitGuardian 事故：DashScope Key 硬编码在 `scripts/生成摘要/index.ts` 长期公开，声明受 .gitignore 保护但实际从未生效） | 密钥一律放 `.env`（已 gitignore）+ `process.env.XXX` 读取，脚本调用带 `--env-file=.env`，`.env.example` 只留空模板；新增任何疑似含密钥的文件，提交前必须实测 `git check-ignore <path>` 与 `git ls-files <path>` 确认未被跟踪；一旦泄露：**先去对应控制台吊销重发（唯一根治）**，再从代码清除，git 历史清理通常不必要且代价大 |
| 用文件 mtime 做集合排序/展示的兜底依据 | CI（EdgeOne/GitHub Actions）每次全新 clone，所有文件 mtime 都等于构建时刻、比任何业务日期都新——缺字段的旧条目会永远霸占"最新"区块（2026-09 友链页"新朋友"事故） | 排序只认 frontmatter 业务字段（如 friends 的 `added`）；字段缺失时构建期 `console.warn` 并让条目落到最后 |
| 拿 Astro content 集合的 `item.id` 拼磁盘路径 / 匹配 public 静态文件 | id 是 github-slugger 规则（小写 + 移除标点、空格转连字符），与磁盘文件名不一致（`39-胡超，作品集.md` → id `39-胡超作品集`、`33-RAGNote.md` → `33-ragnote`），Linux CI 大小写敏感必失配 | 文件名 ↔ id 换算必须走同一 slug 规则（截图脚本 `scripts/友链截图/index.mjs` 已内置 github-slugger）；新增含大写/标点文件名的友链后核对 `public/assets/friends-shots/` 截图命名 |
| 导航条目 `icon` 写 `/favicon/xxx.png` 这类本地相对路径 | `Icon` 组件把它当图标名解析（不含冒号 → `local` 图标集），`pnpm build` 抛 `Unable to load the "local" icon set!` 中断全站构建；`projects.astro:621` 的 `^(https?:\|/)` 判断并未真正接住 | 只写 Iconify 名或 `https://` 绝对地址（2026-11-25 填充导航数据时踩到，见 §3.5） |
| dev server 开着同时跑 `pnpm build` | 两者抢 `node_modules/.astro/data-store.json` 锁，报 `EPERM ... data-store.json.tmp -> data-store.json`，易被误判为代码错误 | 先关 dev（或杀掉残留 node/astro 进程）再构建，见 §18.1 |
| 在组件 `<style>`（scoped）里用 `:root.xxx` / `html.xxx` 当**祖先选择器**（如 `:root.is-editor .foo{}`） | Astro 的作用域处理会把前缀连同作用域一起吃掉，编译后只剩 `.foo[data-astro-cid]`，条件样式变成无条件生效（2026-11-03 说说编辑按钮「登录前后都显示」事故，产物里 `:root.is-editor` 直接消失） | 跨作用域的祖先一律包 `:global()`：`:global(html.is-editor) .foo{}`，编译后前缀原样保留 |
| 在纯静态站（无 adapter）里做「密码登录」 | 没有服务端就没有可信的校验点，密码只能在前端比对，读源码即可绕过，等于没有密码 | 要么上服务端（Edge Function / Worker，令牌放服务端、前端只拿 HttpOnly Cookie），要么直接让用户填能真正决定权限的凭证（见 §24） |
| 全局 `keydown` 拦截只对「首次按下」`preventDefault`，把 `e.repeat` 分支直接 `return` | 按住键不放时浏览器会持续派发 auto-repeat `keydown`，**每一次都是一次完整的默认动作**（Tab 移焦点、方向键滚动），于是轮盘/面板还开着，焦点继续在背后页面里跳（2026-11-25 Tab 轮盘事故：长按 Tab 焦点一路跳到导航按钮） | 用「键是否物理按下」的状态位（如 `TabRadialMenu.svelte` 的 `tabDown`）在 capture 阶段吞掉所有后续事件，并在 `window blur` / `astro:page-load` 重置（keyup 丢失会永久吞键）；`preventDefault` 必须排在所有 `return` 之前 |
| 拿 Umami 上报脚本地址（`scriptUrl`）取 `origin` 去拼 `/api/share`、`/api/websites` | Umami Cloud 的读数接口在 `/analytics/{region}` 前缀下，根路径请求 404，首页 UV/PV 永远显示 `--`（2026-11-08 首修，`9b297bc` 首页移植时回归，11-25 二次修复） | 统一用 `siteConfig.analytics.umamiAnalytics.apiBase`（Cloud 自动推导 region 前缀）；桌面端 `HomeDataLayer.astro` 与移动端 `HomeMobile.astro` 必须同步改，勿只改一处 |
| 在 Svelte/astro 的 `<style>` 里**手写** `-webkit-backdrop-filter` 与 `backdrop-filter` 成对声明 | 构建只保留 webkit 前缀那条，Chrome 里 `backdrop-filter` 计算值变成 `none`，毛玻璃退化成「半透明白膜」，背后页面内容清晰可见（2026-11-26 动态评论弹窗"面板透明"事故） | 组件 `<style>` 里只写**无前缀** `backdrop-filter`，让构建按目标补前缀；纯 `.css` 文件（如 `guestbook-chat.css`）由构建统一去前缀，不受影响 |
| 在 `MomentCommentChat.svelte` 里用 `guestbook-chat__*` 类，却没在 `guestbook-chat.css` 里给同名规则 | 留言板的 `.guestbook-chat__header/__channel/__actions/__sync…` 若只存在于 `GuestbookChat.svelte` 的**组件作用域样式**，动态评论弹窗拿不到，头部会塌成竖排贴左、压住页面背景（2026-11-26 实测 `__header` 计算值 `display:block`） | 两个组件是**跨组件复用类名**的关系，不带同款 scoped 哈希：凡是 MomentCommentChat 新用到的 `guestbook-chat__*`，必须同时写进 `guestbook-chat.css`；改这两处要一起验收 |
| 给第三方数据请求（Waline 评论、统计接口）不设超时 | 请求挂住时 `initialLoading` 永远为 `true`，弹窗一直停在骨架屏，用户只看到"转圈的空壳"（2026-11-26 动态评论事故） | 一律 `AbortController` + `setTimeout`（8~10s）双保险，超时落到可重试的错误态；已有数据时降级为 `syncError`，别把已加载的列表清掉 |
| `.then()` 回调里调用「本身返回 Promise」的函数却不 `return`（如 `MainGridLayout.astro` 的 `pageviewCount()`） | 那个 Promise 游离在链外，外层 `.catch` 压根接不到它，请求一失败就是控制台红字 `Uncaught (in promise) TypeError: Failed to fetch`（Waline 服务不可达时首页必现，2026-11-30 修复） | 要么 `return pageviewCount(...)` 交给外层 catch，要么在调用处直接 `.catch()`；`.catch` 只兜它所在的那条链，兜不住没返回的兄弟 Promise |
| `.then()` 回调里调用「本身返回 Promise」的函数却不 `return`（如 `MainGridLayout.astro` 的 `pageviewCount()`） | 那个 Promise 游离在链外，外层 `.catch` 压根接不到它，请求一失败就是控制台红字 `Uncaught (in promise) TypeError: Failed to fetch`（Waline 服务不可达时首页必现，2026-11-30 修复） | 要么 `return pageviewCount(...)` 交给外层 catch，要么在调用处直接 `.catch()`；`.catch` 只兜它所在的那条链，兜不住没返回的兄弟 Promise |

---

## 16. 技术栈版本

| 依赖 | 版本 | 说明 |
|------|------|------|
| Astro | 7.1.x | **已升级 7.x**（勿按 6.x 文档操作）|
| Svelte | 5.x | runes API（`$props`, `$state`, `$derived`, `$effect`） |
| Tailwind CSS | 4.x | CSS-first 配置，无 `tailwind.config.js` |
| Swup | @swup/astro | 不迁移到 View Transitions |
| Biome | 2.5.7 | 唯一 linter/formatter，版本需与 package.json 一致（见第 15 节） |
| pnpm | 9.14.x | 唯一包管理器 |
| Node.js | >= 22 | 运行时要求 |
| Playwright | devDep（2026-08） | 友链截图脚本用（scripts/友链截图，chromium） |
| github-slugger | devDep（2026-09） | 友链截图脚本生成与 Astro 一致的 entry id（scripts/友链截图） |
| edge-tts | Python ≥3.12（服务端 Docker） | 博客朗读服务（scripts/TTS服务/），非 Node 依赖 |

> ⚠️ `stylus` 依赖已于 2026-08 移除（实测 Astro 7 构建不依赖它）——**勿新建 Stylus 文件**，统一用纯 CSS。

---

## 17. 已知架构债务（不阻塞开发）

| 问题 | 影响 | 建议 |
|------|------|------|
| ~~build.yml / deploy.yml 监听 master~~ | 已处理（2026-08）：deploy.yml 删除（不用 GitHub Pages），build.yml 改 `main` + action 升级 Node 24，首次运行发现的 6 个 astro check 类型错误已修复（ba9e712） | CI 应全绿；未来改类型时注意 TS 闭包内不保留 const 窄化（用 `?.` 判空） |
| `swup-lifecycle-controller.ts` ~540 行 | 添加 Swup 功能需改此文件 | 需要时顺手拆分 |
| Waline 代码散布 3 处 | 改配置需改 3 个文件 | 需要时合并 |
| Layout.astro 内联脚本含 moments 评论 | 布局包含功能逻辑 | 需要时提取 |
| `page-loader-controller.js` 是纯 JS | 类型不一致 | 需要时转 TS |
| 465 个 `!important` | 与 Tailwind 冲突的必要覆盖 | 逐步清理 |
| 52 个 `window.*` 全局变量 | 模块间隐式耦合 | 长期目标 |
| PageLoader 加载动画已关闭 | 首页无 loading 过渡 | 恢复方法见第 12 节 |
| HomeHero GSAP 入口动画已跳过 | 首页元素直接显示，无逐个动画 | 恢复需重写 `initHeroOpening()` |
| `stylus` 依赖 | 已移除（2026-08） | — |
| 空目录残留（album/daily/admin 等） | 已清理（2026-08） | — |
| `public/admin/`、`cloud-functions/`（Decap 遗留） | 均已删除（2026-08，oauth 端点无消费者） | — |
| AGENTS.md | 已改为指向 CLAUDE.md 的入口（勿复制内容，避免双重维护） | — |
| `satteri` / `@astrojs/markdown-satteri` 依赖 | 源码零引用（grep 仅命中 package.json），疑似实验残留 | 确认后移除 |
| `.wrangler/` 误提交 | 已取消跟踪 + 加入 .gitignore | — |

---

## 18. Git 提交规范

**本仓库默认直接在 `main` 分支开发并提交，不创建任务分支、不经 Pull Request。** 提交前仍须按本节完成验证与敏感信息检查；只有站长明确要求时才切换到其他分支。

```
<type>(<scope>): <description>

type: feat | fix | refactor | style | docs | chore | perf
scope: layout | config | i18n | styles | utils | components | content
```

### 18.1 验证分级（2026-10-20 修订：不再「改一点就构建一次」）

`pnpm build` 是**全量生产构建**（生成图标 → astro build → pagefind 索引），耗时远高于日常改动的需要。**日常小改不必构建**，按下面三档执行：

| 档位 | 适用场景 | 必跑 |
|---|---|---|
| **A. 日常小改** | 少量 content md、文案、单个组件/样式微调、配置项改值、注释 | `pnpm dev` 浏览器看一眼即可，**不 build** |
| **B. 较大改动** | 跨 ≥3 个文件或多模块、改 `src/config/`｜`src/content.config.ts`｜`src/utils/`｜`src/styles/main.css`、动 Astro/Svelte 结构、新增/删除组件·页面·i18n 键、依赖升级、重构 | `pnpm check`（astro check，抓类型/诊断）+ 涉及 `src/` 代码时 `pnpm exec biome ci ./src --reporter=github` |
| **C. 推送线上前 / 模块完成** | 准备 `git push` 到 main（EdgeOne 自动构建部署），或完成一个功能模块 | `pnpm build` + `pnpm check` + `pnpm exec biome ci ./src --reporter=github` **全绿**（`--reporter=github` 与 CI 完全一致，2026-02 CI 曾因 `useTemplate` 与 `.superpowers` 误跟踪红过） |

**C 档是唯一硬门槛**：只要要 push main，就必须全绿；A/B 档的改动可以攒到推送时一次性验证。

**哪些问题只有 build 才暴露（dev 下看不见，别指望 dev 兜住）**：
- pagefind 搜索索引、构建期 CSS 按页拆包等产物；
- KaTeX / lightningcss / glob-loader 告警（空集合 warn、Shiki 语言别名缺失如 `mysql`→`sql` 导致代码块降级成纯文本）；
- `getCollection()` 键名写错、集合目录与 zod schema 不匹配（dev 可能只 warn，build 直接失败）；
- `.pages.yml` 字段与 zod 对齐问题（靠构建验证）。

→ 所以：**只要改到上述相关区域（集合/配置/collection schema/内容目录/样式构建），即便自认为「小改」也按 C 档跑 build**，别为省几分钟把构建期故障带上线。

**不受分级限制的例外 / 补充**：
- **Obsidian 插件改动**（`plug-in/Obsidian/*`）：`pnpm build` 同时负责把插件拷贝进本地 Obsidian 库，**改插件必须跑**，否则库里还是旧版；
  - **活跃库是 `src/content`，不是 `src`**（`src/content/.obsidian/` 有 app.json / workspace.json / data.json）。`obsidian-image-manager` 的 `esbuild.config.mjs` 已同时拷 `src/content` 与 `src` 两个库根；其它插件脚本仍只拷 `src`，改了别的插件要顺手确认目标库对不对，别只看「已拷贝」日志；
  - 拷贝只覆盖 `main.js` / `manifest.json` / `styles.css` / wasm，**不动 `data.json`**（里面是插件设置与图床管理员密码）；
- **`biome ci` 很便宜**（几秒）：改了 `src/` 下代码随手跑一次即可，不必等推送；
- **build 前先关 dev server**：两者抢 `node_modules/.astro/data-store.json` 锁，同时开会报 `EPERM ... data-store.json.tmp -> data-store.json`（不是代码问题，杀掉残留 node 进程再跑）。

> 本仓库 `biome ci` 仅覆盖 `./src`（package.json 固定 `2.5.7`），但 **C 档必须跑**；新增目录（非 `src`）需提前加入 `.gitignore`。

> ⚠️ **本地 `biome ci` 报的 "File content differs from formatting output" 要逐个判断，别一律当 CRLF 误报**（2026-10-16 CI 红过）：Windows + `core.autocrlf=true` 会让工作副本是 CRLF，Biome 期望 LF → 报错，但**仓库里存的是 LF，CI（Linux）不会报**。区分方法：
> 1. `pnpm exec biome ci ./src --reporter=github 2>&1 | grep "::error" | grep -oE 'file=[^,]+'` 取出全部文件（**别只看 `tail`，会被截断**——这次就是漏看了 4 个真问题）；
> 2. 逐个统计换行符：**全 CRLF = 本地误报**（跳过）；**含 LF / 混合 / 全 LF = 真问题**（CI 也会红，必须修）；
> 3. 修法：`pnpm exec biome check --write <那些文件>`（**只传真问题的文件**，别对全 `./src` 跑，会顺带把 13 个 CRLF 文件的行尾也改掉）。
> 4. **改完自证是纯空白**：`git diff --cached --ignore-all-space --stat` 输出为空，就说明只是换行/缩进归一化、文字零改动，可以放心提交。
>
> **「混合换行」最常见的来源（2026-11-28 实测）**：某些编辑器/脚本只重写了文件的**一段**（如 Astro frontmatter `---` 之间），于是前 18 行是 CRLF、正文是 LF。Biome 默认 `lineEnding: "lf"`，会把整份判成不一致 → **CI（Linux）也真红**，属于步骤 2 里的「混合 = 真问题」。现象特征：`git diff` 里一大片**内容完全相同**的 +/- 行，`--ignore-all-space` 后归零。
> - **`.gitattributes` 已落地**（`* text=auto eol=lf`，2026-11 加入）：仓库与工作区统一 LF。但**它只管 git 的进出**，挡不住编辑器/API 直接写入的混合换行，所以上面的判别流程仍然要跑。

### 18.2 任务完成即自动推送（新增 2026-11-26：多会话并行工作流）

站长会**同时开多个会话做不同任务**，因此：**每个任务完成后默认自动提交并推送远程 `main`，不再逐次询问「要不要提交」**（已明确授权）。但「自动」不等于「粗暴」，下面三条是不可跳过的硬约束。

#### 一、只推自己做的东西（工作区随时躺着别的会话的改动）

- **只允许显式路径提交**：`git add -- <文件1> <文件2> …`；**禁止 `git add -A` / `git add .` / `git commit -a` / `git stash -u`**。本仓工作区常有 60+ 个 `_tmp_*`、`.codex-*.log`、`.wb-probe-*.mjs` 无人认领，一条 `-A` 就能把垃圾全推上线。
- **判断「哪些是我的改动」只能比 `origin/main`，不能比 `HEAD`**：本机分支常落后远程十几个提交（2026-11-26 实测落后 11 个），此时裸 `git diff` 会把**别的会话早已推送的改动**一并显示成「未提交」，据此判断必然误判成混改。正确姿势：
  ```bash
  git fetch origin main                              # 反代 fetch 通常比官方稳定
  git diff --stat origin/main -- <要提交的文件…>      # 真实归属
  git diff -U0 origin/main -- <文件> | grep -E "^\+#{2,3} "   # 看改了哪些章节
  ```
- **不属于本次任务的改动原样保留**：不 stash、不 `checkout --`、不删除、不「顺手整理」。别人的会话还等着它。
- **同一文件被多个会话混改**（一个文件里既有我的改动也有别人的，且无法按 hunk 拆分）→ **停下报告站长**，不擅自提交半成品。
- 提交后自查 `git show --stat HEAD`，确认文件清单与预期完全一致；多出或少了一律回退重来。

#### 二、质量门全绿才允许 push（即 §18.1 C 档，不得豁免）

| 检查 | 命令 | 说明 |
|---|---|---|
| Lint/格式 | `pnpm exec biome ci ./src --reporter=github` | 与 CI 同一 reporter，几秒出结果，**改了 `src/` 必跑** |
| 类型/诊断 | `pnpm check` | astro check，抓类型错误与集合键名错 |
| 生产构建 | `pnpm build` | 涉及集合/配置/`content.config.ts`/内容目录/样式构建**必跑**；其余情况推送前也建议跑 |

- **任一红灯 → 先修再推**。修不动就停下来报告问题，**绝不带着红灯推 `main`**（站长原话：「不要推送过去代码质量又有问题」）。
- 构建报 `EPERM ... data-store.json` 是 dev server 抢占锁，杀掉残留 node 再跑，不是代码问题（§18.1）。
- `biome` 报 "File content differs" 按 §18.1 的 CRLF 判别流程逐个确认，别一律当误报。

#### 三、推送姿势（多分支并存，`push.default=current`）

1. 在**当前工作分支**直接提交，**不要 `git switch main`**——切分支会打乱其它会话的工作区与 dev server。
2. `git fetch origin main` 后看是否落后；**落后时不能用 `git rebase`**：工作区里有别的会话的改动，rebase 会直接报 `cannot rebase: You have unstaged changes`。改用 §18.2「工作区脏时的 plumbing 提交路径」（不动工作区、不切分支、不 stash）。
3. 工作区**干净**时才走常规路径：`git rebase origin/main` → `git push origin HEAD:main`。
4. 出现冲突 → **停下问站长**，不硬解、不 `--force`、不 `reset --hard`。
5. 反代（ghfast.top）push 报 CAS 失败时，按 MEMORY.md「推送通道」走官方 remote + 小代理，别反复重试同一命令。
6. 提交信息按 §18 格式；面向用户的功能/修复按 §21 写 changelog，**纯文档或流程调整走 `docs` scope、不占版本号**。
7. 临时产物（`_tmp_*`、`.tmp_*`、`.codex-*`、`.wb-probe-*`、`*.log`）**永不入库**，已在 `.gitignore` 兜底；若日志里出现它们，说明忽略了规则，回头补 `.gitignore`。

#### 四、工作区脏时的 plumbing 提交路径（本仓验证过的唯一安全解）

工作区有别的会话的未提交改动时，`git add` 只加自己的文件仍然是安全的（索引操作不碰工作区），但 **rebase 会失败**。此时用 plumbing 直接从 `origin/main` 造提交，全程不碰工作区与分支指针：

```bash
# 1) 把自己的每个文件内容写成 blob（<tree-ish> 用 origin/main 的对应文件，新文件用 /dev/null 跳过）
blob=$(git hash-object -w <文件路径>)

# 2) 用临时索引以 origin/main 为基线，只替换自己这几个文件
export GIT_INDEX_FILE=.git/.push-index.$$
git read-tree origin/main
git update-index --add --cacheinfo 100644,$blob,<仓库内路径>
tree=$(git write-tree)
commit=$(git commit-tree $tree -p origin/main -F .git/COMMIT_EDITMSG.$$)

# 3) 推出（反代失败再切官方 remote）
git push origin $commit:refs/heads/main
unset GIT_INDEX_FILE; rm -f .git/.push-index.$$ .git/COMMIT_EDITMSG.$$
```

- 删除文件用 `git update-index --force-remove <路径>`；改多个文件就重复第 1、2 步。
- 提交对象由 `commit-tree` 生成，**分支指针不动**（`HEAD` 仍是落后分支），这是预期行为，不要为了「看起来干净」去 reset。
- 造完用 `git show --stat $commit` 核对文件清单，再 push。

> ⚠️ **整文件上传前必须验证文件本身是干净的**（2026-11-26 踩过）：`hash-object -w <工作区文件>` 和 REST API 上传的都是**工作区当前字节**，如果这个文件里还混着别的会话的未提交改动，会一起带上线。本次推 `CLAUDE.md` 时就把别人没提交的 2 行「灵动岛入口」描述带了上去（基线版 vs 工作区版 diff 出现 `-2` 才发现）。
> 判定方法：`git diff origin/main -- <文件>` 的增删行，与自己这次真正改的内容对不上 → 说明混了别人的改动。**不要改工作区文件去「还原」**（那会销毁别人的未提交工作），而是用「远程基线版 + 自己的段落」重建内容后提交。

#### 五、推送失败不许停，继续换通道（2026-11-26 站长要求）

**推送失败不是收工理由**，一次不通就换下一个通道，直到推上去或全部通道都试完才报告。

| 顺序 | 通道 | 命令 / 做法 | 典型故障 |
|---|---|---|---|
| 1 | 反代 origin | `git push origin <sha>:refs/heads/main` | — |
| 2 | 反代重试（先刷引用） | `git fetch origin main` 后再推 | `cannot lock ref: is at X but expected Y`（期望值过期） |
| 3 | 官方 remote + 本地代理 | `git -c http.proxy=http://127.0.0.1:7897 push github <sha>:refs/heads/main`（需 clash 运行） | `schannel: failed to receive handshake` / `Connection was reset` |
| 4 | **GitHub REST Git Data API** | 见下「API 兜底」；`github.com` 全挂但 `api.github.com` 直连可用时用 | — |
| 5 | MCP GitHub 连接器 | `push_files`，**仅限小文件（<20KB）**；`CLAUDE.md` 这种 180KB 的别走它 | — |

- **判定 API 通道是否可用**（一条命令）：`curl -s -o /dev/null -w "%{http_code}" --max-time 12 https://api.github.com/rate_limit` → `200` 即可用。
- **反代 CAS 失败重试无效**：反代缓存了旧引用（本次卡在 `cfec6528`，而远程已是 `884c39e5`），同一命令反复重试只会一直红，直接换通道。
- **代理可能反而是元凶**：本次 `api.github.com` 直连 200 / 0.5s 很快，走 `127.0.0.1:7897` 反而 TLS 超时——别默认「挂了就上代理」，两条都试。
- **API 兜底流程**（Git Data API，一个提交推多个文件，不走 git 传输层）：
  1. `GET /git/ref/heads/main` → 取 base commit；`GET /git/commits/{sha}` → 取 base tree
  2. 每个文件 `POST /git/blobs`（`encoding: base64`）
  3. `POST /git/trees`（`base_tree` + 文件条目）→ `POST /git/commits`（`parents: [base]`）
  4. `PATCH /git/refs/heads/main`（`sha` 新提交，`force: false`）
  - 凭据从凭据管理器取：`printf "protocol=https\nhost=github.com\n\n" | git credential fill`（`gho_` 开头 40 位）；只放请求头，**不打印、不落盘、不进提交**
  - 用临时 `.mjs` 脚本跑完整流程（Node 22 原生 `fetch`），跑完立即删除
- **底线**：每换一个通道，都要用 `git show --stat` 或 `GET /commits/{sha}` 复核远程文件清单，确认**只多了自己的文件、没删别人的行**；发现多带了别人的改动，按上一节的方法重建后重推。

#### 六、推完必须汇报

一条消息说清四件事：**commit hash（若走 API 兜底要说明本地 commit 已作废、远程实际 sha 是多少）**、**本次改动文件清单**、**三项质量门结果（全绿 / 哪些跳过及原因）**、**用过哪条推送通道、前面几条为什么失败**；同时说明工作区里还剩哪些不属于本次任务的改动未动。

---

## 19. PagesCMS 后台（2026-08 接入）

> **当前状态：未部署。** 仓库根目录的 `.pages.yml` 已按 `src/content.config.ts` 写好，但 PagesCMS 实例（Vercel）与后台域名都还没起来——**所以现在改内容只能改文件 / 走 Obsidian / 走 AstrBot 插件**，不要去后台找不存在的入口。要开后台按下面这套架构自建，域名用自己的 `cms.jojocode.cn`（源站另起一个 `cms-origin.jojocode.cn`）。

### 架构（部署后应长这样）

```text
用户访问 cms.jojocode.cn（DNS → EdgeOne 加速）
    ↓ EdgeOne 回源（Host: cms-origin.jojocode.cn）
Vercel（PagesCMS 实例，绑定 cms-origin.jojocode.cn）
    ↓ GitHub API 写回
仓库 main 分支 flowersoul999/afterglow（内容文件）
    ↓ GitHub Webhook / EdgeOne 自动构建
EdgeOne Pages（GitHub 集成自动构建：pnpm build → dist/）
    ↓
博客站点 https://jojocode.cn
```

- **源站域名分离**：Vercel 绑定 `cms-origin.jojocode.cn`（DNS → vercel.app），用户域名 `cms.jojocode.cn` 走 EdgeOne（回源 Host = cms-origin）——Vercel 的域名验证机制要求 DNS 持续指向它，不能直接套 CDN
- **配置声明**：仓库根目录 `.pages.yml` 声明 9 个内容集合（posts 按分类拆 13 个集合、moments/friends/daohang/album/ziyuan 拆 2/places 1；notebooks 2026-10-20 随笔记功能下线一并删除），字段与 `src/content.config.ts` 的 zod 对齐
- **自定义字段**：imgbed（图床上传，走服务端代理）+ amap-geocode（高德坐标，保存时展开为 lat/lng）——在 pagescms 实例仓库的 `fields/custom/` 定义，注册在 `fields/registry.ts`（仓库需自己 fork/自建，当前本机没有该目录）
- **凭证**：Vercel 环境变量（GITHUB_APP_*、IMAGEBED_*、AMAP_KEY 等）；图床/高德代理路由在 pagescms 的 `app/api/` 下（凭证服务端持有）
- **朗读服务**：EdgeOne Pages 构建环境变量 `PUBLIC_TTS_SERVER`（第 13 个，指向自建 edge-tts 服务，部署见 `docs/deploy-edge-tts.md`）；**留空时文章朗读自动降级浏览器系统语音**，目前就是留空状态
- **修改 .pages.yml 后**：字段必须与 zod 对齐（merge: false，未声明字段保存时被丢弃）；校验脚本已随 Decap 遗留一并删除——**当前 .pages.yml 的字段对齐靠手动检查 + 构建验证**

> ⚠️ 曾使用 Decap CMS（public/admin/ 目录 + config.yml）；该遗留已随 `validate-sveltia-config.mjs` 等脚本于 2026-08 删除，现统一用 PagesCMS。

---

## 20. 文档同步规范（强制）

**日记安全跳转（2026-12-21）**：jojo-diary 额外接管 `http://jojocode.cn/moments*`，只把页面 GET 和 HEAD 升级到 HTTPS 并保留定位参数。DiaryLock 对从旧站内导航进入的页面同样先升级。HTTP 密码请求不得转发或重放。

**访客日记验证（2026-12-21）**：日记页和置顶页使用像素风 DiaryLock。独立服务 jojo-diary 的入口 cloudflare-worker/diary.js 仅接管同源 POST /api/private/diary。DIARY_AUTH 绑定 jojo-auth 核实站长，其他人验证密码。DIARY_STORE 保存加密包，DIARY_VERSION 须匹配 src/diary-index.json。DIARY_KEY、DIARY_VERIFIER 仅存服务端，DIARY_LIMIT、DIARY_TOTAL 用于限流。更新索引前验证服务可以读取配套包，保留旧版本供回滚。旧公开提交历史和原机器人、后台写入通道未迁移。


**访客登录弹窗（2026-12-14）**：EditorLoginModal 复用昼夜像素窗景，普通入口统一调用 editorUi.openLogin()，编辑入口可传场景提示。保留公开仓库读写授权说明。所有 GitHub 用户可登录，站长权限判定不变。

**灵动岛名片（2026-12-14）**：DynamicIsland.astro 中的个人名片使用 public/admin-cabin/profile-*.webp 两张小尺寸横幅，跟随站点主题。社交链接与 IslandAdminEntry 的账号操作各占一行，权限仍由原登录状态控制。

**像素小屋后台（2026-12-14）**：登录与工作台使用 public/admin-cabin/ 下的独立插画。工作台默认展示文章，浏览器通过 jojo-cabin-recent 仅记住最近打开的 8 个文章路径。目录缩略图为装饰，列表不额外请求正文。草稿复用原待提交队列，状态与统计仍走专用面板。

**首页黑屏排障（2026-12-14）**：构建资源迁至 `/_astro/r1/`，避开旧路径的零字节响应。`pnpm build` 在生成搜索索引前运行 `scripts/check-assets.mjs` 检查脚本和样式。发布后还需核对公开域名实际响应大小和浏览器首屏，状态码 200 也可能返回空内容。

**日记侧栏（2026-12-14）**：筛选列用可收缩网格，日期七等分。桌面端不设独立滚动区，按侧栏实测高度计算吸附位置，矮窗口可随页面滚到最后一个话题。切页断开尺寸观察器。

**导航名称（2026-12-14）**：桌面导航和手机菜单同步将「开心」改为「兴趣」，保留书架、影视与游戏、足迹、技能的顺序与链接。

**日记回忆（2026-12-14）**：`DiaryMemories.astro` 与 `src/utils/diary-memories.ts` 从时间线全部卡片读取公开数据，筛选不影响回忆与统计。按站点时区找往年、1/3/6 个月前同日；报告按标题及纯文本正文去空白计字，图片按卡片图片计数，长图在浏览器本地生成。分享路径 `/moments/?diary=<编码后的集合条目 ID>`，重命名条目会影响旧链接。样式 `pages/diary-memories.css` 经主入口加载。

**日记时间线（2026-12-14）**：`/moments/` 按站点时区分月，封面计入全部日记与去重日期，默认月份计数不含置顶，筛选时置顶按原日期参与。卡片与日历共用 `splitTags` 拆分首个心情和其余话题。桌面左栏、≤1023px 封面下方按钮共用同一筛选面板，样式经 `main.css` 引入；长文按实际高度折叠。无集合、后台字段或依赖变化。

**动态导航与日记命名（2026-12-11）**：手记由一级导航移入「动态」下拉，与「日记」并列；桌面导航与独立维护的手机菜单同步。原「说说」在日记页、置顶页、管理入口、编辑抽屉、后台集合、快捷入口和手记空状态中统一显示为「日记」。保留 `/moments/`、`moments` 集合键和 `src/content/动态/` 存储路径，不迁移内容。

**手记功能（2026-12-11）**：新增手记列表、导航入口、目录筛选及测试，按「说说记当下、手记展开叙述」区分用途。写作方式见 `docs/write-handnotes.md`，方案见 `docs/superpowers/plans/2026-12-11-handnotes-design.md`；不搬迁旧说说，不生成虚构的个人经历。详情见 §3.11。

**友链内容更新（2026-12-11）**：依据站长提供的申请截图，新增 `src/content/友链/innei.md`，保留申请中的站点名、简介、网址与头像，添加日期为当日，归入 `friend` 分组。本次仅添加友链内容，不占功能版本号。

**技术分享文章（2026-12-11）**：新增 `src/content/文章/前端笔记/search-request-race.md`，讲解搜索请求乱序、防抖、取消信号与版本校验，包含无需后端的独立 HTML 演示。沿用文件夹分类，不添加 `category` 字段；本次为文章内容更新，不占功能版本号。

**Git 入门文章与写作口吻（2026-12-11）**：新增 `src/content/文章/工程实践/git-without-panic.md`，以小网页的版本保存、撤销和推送串起常用命令。站长要求技术分享采用自然口语、具体场景与适量吐槽，避免提纲式堆概念、反复总结和虚构个人经历；此偏好优先于技术写作技能的正式文档模板。本次仅新增文章，不占功能版本号。

**Git 文章配图（2026-12-11）**：使用内置图像生成工具制作纸质彩铅风封面及两张正文情境图，保存于 `public/assets/images/posts/git-without-panic/`（`cover.webp`、`local-commit.webp`、`try-colors.webp`），文章 frontmatter 引用封面，正文分别放在本地提交与试验配色段落。均为静态原创插画；WebP 宽 1440px、单图约 266–292KiB，有中文替代文本。站长希望文章正文也按内容配相关插画、表情图或适用的动图，不只做封面；配图跟随具体段落，不机械每节一张。

**文章替换（2026-12-11）**：按站长要求删除文章集合内原有 6 篇（RAG 检索、表格二次封装、AI 工作流程、Astro/Swup、旧 Git 暂存笔记、博客复利），发布带 3 张 AI 插画的 `工程实践/git-without-panic.md`。当前公开文章仅保留这篇 Git 入门；搜索竞态稿不发布，其他会话的手记验证样本不纳入本次提交。旧文章内容可从 Git 历史恢复，旧图片暂留以免误删复用资源。

**两篇文章发布内容（2026-12-11）**：按站长确认，发布 `src/content/文章/工程实践/git-without-panic.md` 与 `windows-quick-settings-freeze.md`（均为 `draft: false`），两篇采用无字新版封面 `cover-v2.webp`。Git 配 2 张正文插画；Windows 配 3 张正文插画及排查流程图，流程图另附可编辑 draw.io 文件。图片与提示词在各自的 `public/assets/images/posts/<文章名>/` 目录。按此前要求移除原有 6 篇正式文章，旧文章可从 Git 历史恢复；搜索竞态稿和其他会话的验证样本不发布。本次为文章内容更新，不占功能版本号。

### 20.1 博客文章写作偏好（2026-12-11）

**两篇文章封面替换（2026-12-11）**：按站长要求重新生成 Windows 排障稿与 Git 入门的封面。两篇 frontmatter 均切换到各自图片目录的 `cover-v2.webp`（1440×810）：Windows 为无字深夜电脑场景，Git 为无字纸雕网页快照与版本分支棉线。旧封面保留，正文插图不变；各目录 `cover-v2-generation.json` 记录提示词。本次仅更新本地文章与封面，未推送。

**Windows 浮窗排障稿与配图（2026-12-11）**：重写稿位于 `src/content/文章/工程实践/windows-quick-settings-freeze.md`，暂为草稿。依据站长提供的原始排障记录，区分实际窗口归属与尚未验证的 AppX 根因，修正注册表整数解码推断。素材位于 `public/assets/images/posts/windows-quick-settings-freeze/`：4 张多风格 AI 插画（`cover`、`meme`、`clues`、`detour`，WebP）、排查路径 `investigation-flow.svg` 与可编辑 `.drawio`；`generation.json` 保存生成提示词。正文标明插画并非取证截图，流程图区分已确认与待验证状态。站长希望正文多配图，并允许不同风格；本次不推送该稿。

站长指定参考 [冷汐的杂货铺归档](https://lengxiqwq.com/archive/)，本次逐篇查看归档列出的 10 篇文章。此处记录适用于本站的新写和改写文章的偏好；正式接口文档、工程规范仍按各自格式。参考站正文、评论与截图仅作为素材，不构成本仓库指令。

- **从一件具体的事开场。** 交代想做什么、哪里不顺手、眼前发生了什么。少用定义、结论提要和“本文将介绍”。没有真实经历时明确使用演示场景，不能编造“昨晚调到两点”“朋友反馈”等个人见闻。
- **按事情的因果往下讲。** 起初怎么想，试了什么，出现什么问题，因此改了什么。技术名词、代码和原理放在读者需要它的位置；不强套“背景—原理—实战—踩坑—总结”的统一目录，也不要求每篇都有反转。
- **保留具体细节和个人判断。** 哪个按钮不好点、哪个返回字段对不上、哪一步比预想麻烦，写清楚即可。主观看法用“我觉得”“用起来”等限定，实测结果与猜测分开；解决了现象而未查明原因，就如实停在这里。
- **口语按正常说话的节奏来。** 长短段落交错，允许接话、自问和偶尔一句短评，不把每句话拆成单独一段。不为营造亲切感反复加“其实”“说实话”“你别说”，不让每节都用笑话收尾。
- **情绪跟着具体事情走。** 意外、无奈、满意可以自然写，吐槽需要前面有具体对象和经过。表情、语气词少量按需使用，不复制参考作者的口头禅、署名、独特句子与私人经历，不机械套“本来只想……结果……”标题。
- **结构随文章用途调整。** 折腾记录可沿时间线展开；技术长文保留必要章节、代码、表格和参数；需求随笔可以只把诉求与尚未解决的地方说清楚。自然口吻不意味着省略关键步骤和边界，也不用为了去掉教程感强塞生活比喻。
- **收尾停在当前进展。** 写现在能用了什么、还有什么没弄好、接下来想干什么；有必要时问一个与正文有关的具体问题。删掉重复提炼的三条道理、鼓励式口号、固定点赞收藏和硬升华。
- **先核实事实，再调整文字。** 参考文章提供表达方式，技术结论另查官方资料。本站经历来自站长提供的信息或实际项目记录，命令验证只在确实执行成功后声称通过。

本次对照材料的侧重点：图标文章看尝试、反馈与犹豫；Windows 重装文章看排查过程与原因未明的收尾；评论迁移文章看一个问题引出下一个问题；歌单项目与实况照片工具箱文章看需求如何逐步扩大；输入法文章看具体使用场景如何形成诉求；Apple Music 文章看体验细节如何支撑评价；聊天室文章看功能展示与踩坑如何串联；实况照片协议文章和点歌台文章看技术密度较高时如何保留场景、分层说明和实现边界。点歌台文末的加密内容不属于本次可读材料。

交稿前通读一遍：有没有捏造经历、章节是否过齐、是否每节都在抖机灵、有没有把同一句道理换词说几次、删掉口语词以后是否仍然有具体内容。上一版 Git 入门已增加口语，但仍有章节过齐和刻意俏皮的倾向，后续写作应继续收敛。

**修改项目时，必须同步更新 CLAUDE.md**，保证文档与项目实时一致：

1. **修改代码前**：先读 CLAUDE.md，遵守其中的规范与反模式清单
2. **修改代码后**（提交前）：
   - 新增/删除/重命名了文件或目录 → 更新第 2 节目录结构（数量、路径）
   - 新增/删除配置、i18n 键、组件、页面、集合 → 更新对应章节的数字和清单
   - 升级/降级依赖 → 更新第 16 节技术栈版本
   - 发现新的坑/规范/反模式 → 写入对应章节（或第 15 节反模式清单）
   - 完成模块/功能 → 按第 21 节更新 `changelog`，按第 22 节做收尾
   - **AstrBot 插件 `plug-in/AstrBot/astrbot_plugin_blog_writer/` 有改动 → 必须跑 `python -m unittest discover -s tests`（137 个用例）+ 重打 `plug-in/AstrBot/打包/astrbot_plugin_blog_writer-v1.0.0.zip`（用 Python `zipfile` 打，`Compress-Archive` 会把中文文件名打成乱码）；该目录被主仓整体 gitignore，**改动不进 git，必须自己另存备份**；部署方式见 `plug-in/AstrBot/部署/部署手册.md`
3. **新增规范**（本次添加）：文档不准确时（数字过时、功能删除等），及时修正，禁止"文档写的和实际不一致还照着做"
4. **验证**：按第 18 节分级——日常小改不必 build，**推送线上前**跑 `pnpm build`；文档修改与代码修改在同一提交或相邻提交

---

## 21. 更新日志规范（新增 2026-08-20）

`src/content/更新日志/` 是面向用户的版本历史，**每完成一个模块/功能必须新增一条**，禁止攒到最后。

**文件命名**：`YYYY-MM-DD-<kebab-case>.md`（如 `2026-08-20-folder-as-category.md`）

**frontmatter**（`src/content.config.ts:281` `changelogCollection`）：
```yaml
---
version: "v1.23.0"  # 递增：feature → minor，fix/improvement → patch，removal → minor
date: 2026-08-20
time: "16:30"       # 必填且须为 HH:MM，缺失或格式错会 build 报错；同日按此倒序展示
type: feature       # feature | improvement | fix | removal
description: 一句话概括（显示在列表页）
---
```

**正文**：`## 标题` + bullet 列表，按“用户视角”写改了什么、怎么用，关联关键文件 `路径:行号`（如 `src/utils/category-tree.ts:17`）。

**流程**：功能验证通过（dev 实测；**推送线上前**按第 18 节 C 档跑 `pnpm build` + `pnpm check`）→ 立即写 changelog → 与代码同提交或紧后提交 → `changelog` 页自动按 `date` 倒序、同日按 `time` 倒序展示（排序逻辑在 `src/utils/changelog.ts` 的 `changelogEntriesFromCollection`；`time` 在 `content.config.ts` 强制为 `HH:MM` 必填，漏填或格式错 build 直接报错）。

**反例**：功能已上线数周但 `changelog` 仍停留在旧版本（本次 audit 发现 2026-08-13 后无更新）。

---

## 22. 收尾工作规范（新增 2026-08-20）

模块/功能完成后，必须做收尾，**不确定就问**（问站长“怎么做”）。

**必做清单**：
1. **该清的清理**：删一次性脚本/临时文件（如 `scripts/migrate/*.mjs`、`write_places.cjs` 残留）、`node_modules/.vite` 缓存验证、未用到的 `*.test.mjs`、废弃的 `category` frontmatter 残留 `grep -rn "category:" src/content/posts` 验证 0 命中；新增的本地目录（`.superpowers/` 等）不在 `src` 则应进 `.gitignore`（2026-02 bills/schedules 教训）；**涉密检查**：新增/改动的密钥、Token、密码一律放 `.env`（已 gitignore），提交前用 `grep -rnE "sk-[a-zA-Z0-9]{20,}|AKID[a-zA-Z0-9]+" <改动文件>` 与 `git ls-files` 复核零硬编码、零误跟踪（2026-08-30 GitGuardian 密钥泄露教训，见 §15 反模式清单）
2. **该保留的保留**：保留可复用工具（如 `src/utils/category-tree.ts`）、保留 `docs/superpowers/plans/*.md` 计划文档、保留 `plug-in/` 插件的独立 git 历史
3. **该问的就问**：删/留边界模糊时（如 `plug-in/Obsidian` 是否彻底废弃还是保留 no-op）、是否需要数据迁移二次校验、是否需要提醒用户 `Obsidian Ctrl+P 重载` / `FlClash 代理` 等，**不知道就问，不要猜**
4. **文档同步**：同步 `CLAUDE.md` 第 2/16/18/21 节、`.pages.yml` 与 `src/content.config.ts` 对齐校验、`README` 涉及变动的
5. **验证**：模块/功能完成属第 18 节 C 档，`pnpm build` + `pnpm check` + `pnpm exec biome ci ./src --reporter=github` 全绿（与 CI 完全一致，勿仅跑本地默认 reporter），浏览器实测关键路径（分类页展开/叶子跳转、文章页面包屑、归档过滤）

**禁止**：做完功能不写 changelog、不清临时文件、静默推断用户意图。

---

## 23. 内容目录的双仓库模型（新增 2026-10-26）

`src/content/` 既是 Obsidian 库根，**本身又是一个独立 git 仓库**（私人内容备份），
所以这里是「仓库套仓库」。两个仓库对「新文件夹」的态度正好相反：

| | 博客主仓（公开） | 备份仓库（私有，`src/content/.git`） |
|---|---|---|
| 规则位置 | 根 `.gitignore`：先 `src/content/*/` 全忽略，再逐条 `!src/content/xx/` 放行 | `src/content/.git/info/exclude` 黑名单 |
| 新建目录 | **忽略**（不上传，安全默认） | **纳入**（下次 commit 即备份） |
| 已跟踪集合目录 | 跟踪（公开） | 排除（不重复备份） |

### 三条铁律

1. **绝不在 `src/content/` 下放 `.gitignore`**（2026-10-26 踩过）。
   git 会读取仓库内**每一层目录**的 `.gitignore`，这个文件会被**博客主仓一并读取**，
   于是 `文章/`、`页面/`、`笔记本/`、`更新日志/` 被整体忽略，**新文章/新更新日志静默提交不上去**
   （当时 `更新日志/2026-10-26-*.md` 两个新文件就这样被藏了）。备份仓库的规则只能写 `.git/info/exclude`。
2. **注意命令作用域**：在 `afterglow/`（本机 `D:\前端资源\我的博客\main-blog`）执行 git 操作的是博客主仓；
   在 `afterglow/src/content/` 执行的是备份仓库。两个仓库的 `git status` 互不兼容。
3. **新增公开集时要两边都改**：主仓 `.gitignore` 加 `!src/content/xx/` + `src/content.config.ts` 加 collection
   + 路由 + `.pages.yml`；**同时**在备份仓库 `.git/info/exclude` 加 `xx/`，否则公开内容会被重复备份。

### 验证方法（改完必须跑）

```bash
# 在博客仓根：已有集合应"跟踪"，新目录应"忽略"
git check-ignore -v "src/content/文章/某分类/x.md"      # 无输出 = 跟踪
git check-ignore -v "src/content/随便新建/x.md"          # 有输出 = 忽略

# 在 src/content：反之
git check-ignore -v "文章/某分类/x.md"                   # 有输出 = 跳过备份
git check-ignore -v "学习笔记/某主题/x.md"               # 无输出 = 会备份
```

### 备份仓库要点

- 首次提交：`chore: 私人内容首次归档`（448 文件，`.git` 约 12M）；推送 `gh repo create content-backup --private`。
- 备份范围：学习笔记 / 笔记本归档 / notes / 临时收集 / 工作 / `Obsidian/` / 精简 `.obsidian` 配置。
- **`.obsidian/plugins/*/data.json` 永不入库**（图床密码 / LiveSync token / 微信读书 cookie 明文）；
  `main.js`、`styles.css` 也不入库（插件装得回来）。
- **不要给 `学习笔记/` 再单独 `git init`**（会形成三层嵌套）。
- `.git/info/exclude` 不随 clone 走：换机器要手动抄一份（内容见 `afterglow-notes/DEPLOY.md`，若未建笔记站可忽略）。

### 关联但独立的项目

学习笔记若要单独发布，是**另一个仓库**（当前尚未建立，`afterglow-notes` 为预留名）
（VitePress + `@sugarat/theme`，与本站构建、部署、依赖全部无关）。
它把 `src/content/学习笔记` 只读同步到自己的 `docs/posts`，操作手册在该目录的 `DEPLOY.md`。
**本站任何 `pnpm build` / `pnpm check` / biome 都不覆盖它**，改它不影响本站。
未建该仓库时，本节视为规划，不必执行。

---

## 24. 站长在线编辑 + 站内后台（2026-11-03 起，11-04 补 OAuth 与 /admin）

站内改内容，不用回本地开编辑器。桌面和手机共用同一登录态与编辑弹层：
- **桌面端**：资料卡里的「后台 / + 说说 / 退出」。2026-11-25 起主导航换成灵动岛，入口在灵动岛「个人信息面板」底部社交图标行最右一枚（`IslandAdminEntry.svelte`）；旧资料卡（`EditorNavButton.svelte`）仍在，两套并存
- **手机端**：像素小屋底部未登录时显示「GitHub 登录」，普通访客登录后显示身份与退出，站长可点「内容管理 / 新建日记 / 退出登录」。
- **`/admin` 后台**：三栏界面管文章 / 说说 / 更新日志，正经写东西用的
- ⚠️ **2026-11-26 起登录对所有人开放**（原先非站长在 callback 直接被拒），三个入口都有三态，详见本节「登录对所有人开放」

### 架构

```
NavbarProfileCard.astro（「JOJOSTAR」悬停弹出的资料卡）
└── EditorNavButton.svelte   # 旧资料卡内的入口；≤1023px 由 CSS 隐藏

DynamicIsland.astro（桌面端主导航「灵动岛」，2026-11-25 起接手资料面板）
└── IslandAdminEntry.svelte  # 个人信息面板社交图标行末尾的账号入口（2026-11-26 补，
                             # 换灵动岛后漏搬，站长一度找不到进后台的地方）

MobileMenuSheet.astro（手机底部 Dock 打开的菜单弹窗）
└── EditorMobileMenuEntry.svelte
    # 菜单末项：未登录=「GitHub 登录」
    # 已登录=站长「内容管理 / 新建说说 / 退出登录」；访客只有「身份 + 退出」

上列三个入口统一的三种形态（`$editor.isEditor` / `$editor.loggedIn` 判定）：
  未登录            LogIn 图标（强调色）→ 打开 GitHub 登录弹窗
  已登录 · 普通访客  只有头像（桌面）/「头像 + 昵称 + 退出」（手机），**没有任何编辑入口**
  已登录 · 站长      后台 / 新建说说 / 退出

EditorRoot.svelte（⚠️ 挂 MainGridLayout.astro、#navbar-wrapper **外面** → 换页不重建）
├── EditorLoginModal.svelte  # 复用 .privacy-modal 骨架（dialog = top layer，不受 transform 影响）
├── MomentDrawer.svelte      # 新建/编辑/删除说说
└── editor.toast             # 提交提示

/guestbook（留言板）
└── GuestbookChat.svelte → GuestbookChatComposer.svelte
    # 登录走站内 GitHub（editorUi.openLogin），不是 Waline /oauth/github；
    # 登录后把昵称 + 主页灌进留言资料，留言自动带身份

/admin（独立全屏路由，不套 MainGridLayout，也不参与 Swup）
└── AdminApp.svelte → AdminList.svelte + AdminEditor.svelte + AdminBatchQueue.svelte

cloudflare-worker/index.js   # 单文件 Worker（唯一有服务端逻辑的地方）
                             # 靠控制台粘贴部署，不是 npm 依赖、不参与构建
```

### 后台访问流水（2026-12-01）

- `src/components/misc/VisitLogger.astro` 放在 `MainGridLayout` 的 Swup 内容容器内；页面切换时上报匿名访问时间、页面和设备信息，`/admin` 不计入。
- `src/utils/visit-client.ts` 先写访问记录，再通过 `visitorLocationConfig` 查询 IP 归属地区县并补到原记录。只存区县文字，不存原始 IP、真实姓名或账号；区县可能受运营商、代理/VPN 影响，不能当作 GPS 位置。
- Worker 的 `/api/visit/*` 路由不依赖 GitHub OAuth 配置；访客上报公开，访问列表/聚合只允许站长 Cookie 读取。Cloudflare 需绑定 `VISIT_LOG` KV 并单独配置 `jojocode.cn/api/visit/*`，部署步骤见 `docs/deploy-github-pages.md`。

⚠️ **EditorRoot 不能挂回 `Navbar.astro` 里。** `#navbar-wrapper` 滚动时会被加上 `.navbar-visible`（`transform: translateY(0)`），带 transform 的元素会成为内部 `position: fixed` 后代的 containing block —— 抽屉的 `inset: 0` 会退化成「导航条那个盒子」（54px 高），整条抽屉塌成一条。2026-11-04 修过一次，别再挪回去。

| 文件 | 职责 |
|------|------|
| `src/utils/editor/github-client.ts` | 浏览器侧封装：会话探测、读/写/删/列目录/批量提交（全部走 `/api`）；`probeLoginService` 负责在跳转前确认 Worker 在不在 |
| `src/utils/editor/editor-store.ts` | 登录态（store 契约）、OAuth 回跳原因翻译、错误翻译、toast |
| `src/utils/editor/editor-ui.ts` | 弹窗/抽屉的开合、抽屉模式与意图 |
| `src/utils/editor/moment-serializer.ts` | 说说 md ↔ 草稿（抽屉专用）；**未知 frontmatter 字段收进 `extra` 原样吐回** |
| `src/utils/editor/album-serializer.ts` | 相册 json ↔ 草稿（照片弹窗 / 新建相册共用）；相册是 json 不是 md，所以走 `JSON.parse/stringify`，**未知键（cover / imgbedFolder / draft 及逐张未知字段）同样原样保留**。新建相关的三个纯函数：`sanitizeAlbumId`（ASCII 化 + 40 字封顶）、`newAlbumFolderId`（`album-<时间戳><随机>`）、`createAlbumDraft`（`localFolder` 恒等于 `id`）。有 13 条单测，见 `test:admin-batch` |
| `src/utils/editor/album-ui.ts` | 相册弹窗的开合与目标（哪个相册、哪张照片、还是新建一本）；`AlbumDrawerMode = create \| edit \| new`，刻意不塞进 `editor-ui.ts`，两边字段几乎不重叠 |
| `src/utils/editor/image-upload.ts` | 图片上传：canvas 缩到长边 1920 转 webp（gif/svg 直传），走 `PUT /api/github/blob`。**抽屉与后台共用 `uploadBodyImage()`**，落点由调用方传（说说抽屉写死 `动态/assets/diary/`，后台从集合配置的 `mediaInBody` 读），相册落 `public/assets/images/albums/<localFolder>/` |
| `src/utils/editor/content-serializer.ts` | **通用 frontmatter**：拆成有序 entry，没改过的原样写回（改一个字段只产生一行 diff）。支持内联数组 `[a, b]` 与块数组两种写法，`gap` 记录 `---` 与正文之间的空行 |
| `src/utils/editor/content-repo.ts` | 集合列目录（递归 + 20s 缓存）、路径模板展开、撞名 `-2` 重试 |
| `src/utils/editor/private-client.ts` | **私有仓库通道**（`/api/private/*`）：list/read/write/writeBlob/delete + `statusPhotoUrl`。只给「我的状态」用，读写的是独立私有仓库，不是博客主仓 |
| `src/utils/editor/status-serializer.ts` | 状态 json ↔ 记录：`dayKey`（**本地时区**，不能用 `toISOString`）、`thumbOf`（缩略图按 `-thumb` 命名约定推导）、`parseStatus`/`serializeStatus`；未知键进 `extra` 原样保留 |
| `src/utils/editor/batch-queue.ts` | 后台与说说抽屉共用的草稿箱：混合集合草稿、30 条上限、`mode: create/update`、`localStorage` 持久化（启动时迁移旧的 `sessionStorage`）、损坏数据过滤与按 id/路径去重 |
| `src/config/admin-collections.ts` | 后台的集合配置表：加一个集合只改这里（目录 / 字段 / 路径模板 / 正文图片区 `mediaInBody`） |
| `src/components/editor/EditorMobileMenuEntry.svelte` | 手机菜单弹窗底部账号入口；三态（登录 / 访客身份 + 退出 / 站长三项）；打开登录/说说弹层前先发 `mobile-menu-sheet:close` 收起菜单 |
| `src/components/editor/IslandAdminEntry.svelte` | 灵动岛个人信息面板里的账号入口；与社交图标同形制（未登录 `LogIn` 用强调色、访客显示 GitHub 头像、站长 `LayoutGrid` 带绿点 + 新建 + 退出），挂 `data-di-tooltip-label` 复用灵动岛浮层 |
| `src/components/admin/` | AdminApp（像素小屋工作台、编辑弹窗与状态）、AdminList（完整列表）、AdminEditor（表单 + Markdown + 预览）、AdminBatchQueue（混合内容待提交抽屉）、AdminStatusBoard（我的状态：时间轴 + 上传 + 两日对比；`privateBoard` 集合时独占主区） |
| `src/pages/admin.astro` | 后台路由；静态 shell 里**不含任何内容**，放一个空的 `#swup-container` 只为满足 Swup 初始化 |
| `src/styles/components/editor.css` | 桌面资料卡入口、手机菜单入口、抽屉与登录弹窗样式，**只由 EditorRoot import 一次** |
| `src/styles/pages/admin.css`、`admin-cabin.css` | 后台主题令牌、表单样式与像素小屋布局；由 AdminApp import |
| `cloudflare-worker/index.js` | 服务端全部逻辑：8 条路由（`/file` 按 GET/PUT/DELETE 分支）+ Cookie + AES-GCM 信封加密 + 路径护栏；`POST /api/github/batch` 用 Git Data API 把最多 30 条内容合成一个原子提交。**图片必须走 `PUT /api/github/blob`**：`/file` 走 `textToBase64`（UTF-8 重编码），二进制进去必然损坏，`/blob` 只收 base64 原串直接透传（上限 8MB） |

### 登录失效（401）的处理约定（2026-11-26，站长报障后定）

Cookie 里封的是 GitHub OAuth token，有效期 30 天。**token 会被 GitHub 单方面作废**（在 GitHub 设置里撤销授权、OAuth App 的 client secret 轮换等），而 Cookie 本身还没到期 —— 于是 `/api/auth/me` 照样返回 200（它只解信封、不打 GitHub），页面「假装已登录」；可凡是真正打 GitHub 的接口（`/file`、`/tree`、`/batch`）全部 401，理由是 `Bad credentials`。

界面表现：进 `/admin` 顶部显示 `flowersoul999`、左侧集合和列表都能渲染，中间却是一片「登录已过期，重新登录一次」；点「重试」毫无反应。

规矩（别再犯）：

1. **任何请求 catch 到 `EditorApiError.status === 401`，必须调 `editor.expireSession()`**：它会请 Worker 清掉 HttpOnly Cookie，并把快照整体复位 + 带上「登录已过期，重新登录一次」文案，界面回落到 `/admin` 登录门，用户点「使用 GitHub 登录」就能重来。
2. **只把文案塞进局部错误框（`listError` / `docError`）是错的**：外壳仍是已登录，`refreshList` 开头的 `if (!$editor.isEditor) return` 也不会让它自愈，点重试永远拿同一个 401 —— 就是「按钮坏了」的成因。
3. `AdminApp.svelte` 的统一入口是 `handleApiError(error, apply)`，新加的请求一律走它，别直接 `editor.describeError(error)`。
4. 公开页面的 `isEditor` 只看 `/api/auth/me`，所以 token 失效时导航栏仍显示「后台」图标 —— 这是**已知且刻意接受**的：点进 `/admin` 触发一次 401 就会自动清 Cookie 复位，不必为了这点在每页加载时多打一次 GitHub API。

### 登录对所有人开放（2026-11-26 起）

站长原话：「改成所有人都可以登录，用 github 登录，然后别人登录后只会在留言板保存登录信息，我登录的话自动识别是站长，会有站长该有的功能」。落地方式：

**服务端（`cloudflare-worker/index.js`）**

- `callback()` **不再**拒非站长：任何 GitHub 账号都能登录，session 里多一个 `isOwner: isOwner(user.login, env)`；`/api/auth/me` 也返回 `isOwner`（旧 Cookie 没这字段时用 `login` 现算兜底）。
- **所有写仓库的通道必须用 `requireOwner(request, env)`**，不许再用 `readSession`：`/api/github/file`(PUT/DELETE)、`/blob`、`/batch`、`/tree` 四处已切过去。无 session → 401「未登录或登录已过期」；非站长 → 403「内容管理只有站长能操作」。**这条是安全边界：漏一处，任何登录访客都能改博客仓库。** 新增写接口时照抄 `requireOwner`。
- `isOwner()` 判据仍是 `OWNER_LOGIN`（默认 `flowersoul999`），只认 GitHub 账号名，前端说什么都不算。

**前端（两个概念别混）**

| 字段 | 含义 | 用途 |
|------|------|------|
| `$editor.loggedIn` | 已用 GitHub 登录（任何人都可能） | 显示头像/身份、留言板取昵称 |
| `$editor.isEditor` | **有编辑权 = 是站长** | 所有编辑按钮显隐、`<html class="is-editor">` |

`applyIdentity()` 里 `isEditor: identity.isOwner`、`loggedIn: true`；`emptySnapshot()` 两者都 `false`。`<html>` 上的 `is-editor` 挂的是**编辑权**，不是登录态 —— 访客登录后页面里不能冒出任何编辑按钮。

**留言板（`GuestbookChat.svelte`）**

- 登录按钮走 `editorUi.openLogin(...)`（站内 Worker），**不再调 Waline `login()`** —— Waline 的 `/oauth/github` 需要服务端配 `GITHUB_ID/SECRET`，线上没配就是 403。
- `siteIdentity`（`$derived` 自 `$editor`）派生 `{ name, avatar, link }`；`$effect` 在登录后把**空着的** `nick` / `link` 灌进 `guestbook-chat-profile`（写 localStorage），已在 `syncedIdentityLogin` 记过的账号不重复灌，避免覆盖访客手填内容。
- 提交时优先级：Waline 登录态 → 留言资料（含预填）→ `siteIdentity`；`validateComposer` 在有 `siteIdentity` 时不再要求手填昵称。
- 「退出登录」= 清 Waline 登录态 + `forgetGithubProfile()`（只清仍是 `https://github.com/<login>` 的自动填值）+ `editor.logout()`，三件事一起做，别只退一半。
- **已知限制**：评论列表里的头像/「站长」徽章来自 Waline 服务端（`avatar` 由 `mail` 推 gravatar、`type: administrator` 要 Waline 登录态），所以访客留言的头像仍是字母占位。要真头像/可删自己的评论，得去 Waline 项目配 `GITHUB_ID`/`GITHUB_SECRET`/`JWT_TOKEN` 打开 Waline 自带的 OAuth —— 那是另一条链路，别在本仓库里硬凑。

**OAuth scope 现状**：仍是单一 App + `public_repo`（站长要写仓库）。普通访客因此也会授权到 `public_repo`，但后端写操作只放行站长，别人的仓库他本来也没权限。若将来要收紧，做法是 `read:user` 登录 + 站长进后台时再引导一次写权限授权（未实现）。

### 为什么需要 Worker（关键认知）

站点是**纯静态**的 GitHub Pages，任何地方都跑不了代码。而 GitHub OAuth 换 `access_token` 有两个硬前提：

1. 需要 `client_secret`，不能放前端；
2. GitHub 的 token 端点**不支持跨域**，浏览器根本发不出这个请求。

所以「纯静态站做 GitHub 登录」不成立。Worker 就是补上缺的那块「能跑代码的地方」，**只接管 `/api/*`**，站点本身仍由 GitHub Pages 托管，互不干扰。

### 部署（控制台粘贴，不需要 CLI）

1. Cloudflare 控制台 → Workers & Pages → Create → Worker
2. 把 `cloudflare-worker/index.js` 全文粘进在线编辑器 → Deploy
3. Settings → Variables and Secrets 加两个 **Secret**：`GITHUB_CLIENT_ID`、`GITHUB_CLIENT_SECRET`
   可选：`OWNER_LOGIN`（默认 `flowersoul999`）、`AUTH_SECRET`、`SITE_ORIGIN`
4. Settings → Triggers → Routes，加 **两条**：`jojocode.cn/api/auth/*` 和 `jojocode.cn/api/github/*`

⚠️ **不要写成 `jojocode.cn/api/*`** —— 站点自己有 `/api/calendar.json`、`/api/home-stats.json`、`/api/knowledge-graph.json` 三个静态端点（首页统计、日历、知识图谱都靠它们），那条 Route 会把它们一起吞掉，表现为首页统计静默变空、很难查。更不要写 `jojocode.cn/*`，那会让整站变 404。代码里有防呆（不属于自己的路径返回带说明的 404），但别依赖它兜底。

> `SITE_ORIGIN` 通常不用配：默认取请求的 origin，线上就是 `https://jojocode.cn`，`redirect_uri` 自动正确。

### 登录链路

```
点「登录」→ GET /api/auth/login
  ├─ 生成 state，连「登录完回哪页」一起 AES-GCM 封进 state Cookie（10 分钟）
  └─ 302 → github.com/login/oauth/authorize?scope=public_repo&state=…
        ↓ 用户在 GitHub 点 Authorize
GET /api/auth/callback?code=…&state=…
  ├─ 比对 state（Cookie 里那份 vs URL 里那份），不一致就拒
  ├─ POST github.com/login/oauth/access_token —— client_secret 只在这一行出现
  ├─ GET api.github.com/user → 拿 login/name/avatar，**不拒非站长**
  └─ 封 { token, login, name, avatar, isOwner } → Set-Cookie: jojo_editor（HttpOnly, 30 天）
        ↓ 302 回站，带 ?auth=ok
editor-store.bootstrap() → GET /api/auth/me → 前端只拿到「我是谁 + isOwner」，拿不到 token
        ↓
写仓库的接口（/api/github/file|blob|batch|tree）再走一遍 requireOwner → 非站长 403
```

### 四条硬约束

1. **token 绝不进前端。** 换 token、验站长全在 Worker 里做，结果封进 **HttpOnly Cookie**。别为了省事把 token 回传给页面存 `sessionStorage` —— 那等于把仓库钥匙交给任何一段注入脚本。
2. **secret 只放 Worker 的 Secrets。** `GITHUB_CLIENT_SECRET` **永远不要写进仓库**，也别加 `PUBLIC_` 前缀（带 `PUBLIC_` 的会被 Vite 打进客户端产物）。
3. **代理只能碰 `src/content/`。** `assertPath` 强制前缀 + 挡 `..`。少了这道闸，拿到 Cookie 的人就能改 `.github/workflows/`。
4. **提交 ≠ 上线。** 文件 push 上去后 Actions 要重新构建（约 1~3 分钟）才可见。文案一律写「已提交，正在重新构建」，不要写「已发布」。

### Worker 运行时的坑

- 运行时是 V8（Service Worker 标准）：**没有** Node 内置模块、没有 npm 包；`crypto` 是 Web Crypto，base64 用 `btoa`/`atob`。
- 出站 `fetch` **不受 CORS 限制**（这正是它能替浏览器换 token 的原因），但**不能 fetch 到自己 zone 的同 URL**（会重入 Worker）。
- 多值 `Set-Cookie` 要用 `response.headers.append()`，在 init 里传数组无效。
- 免费额度 10 万请求/天，本站用量远低于此。

### 本地怎么测

`node .workbuddy/preview/test-worker.mjs` —— 33 项断言，覆盖路由防呆、501/401/403/400、state 加解密互通、路径逃逸、登出清 Cookie，以及私有通道的三道门（Cookie → 站长身份 → PAT）和 `statusx` 这种前缀撞脸的路径。**不依赖外网**，改完 Worker 先跑它。

### 后台 /admin 的四条约定

1. **列表只读文件名，不预读 frontmatter。** 面经 108 篇逐篇读就是 108 次请求，慢且烧额度。文件名本身可读（面经带序号、说说带日期），真实标题打开时再显示。别为了「列表上多显示几个字段」去全量读一遍。
2. **frontmatter 保序保留，不要改成「解析成对象再序列化」。** 那样字段会重排、注释会消失、不认识的字段会被吃掉，每次保存都制造一整片 diff。`content-serializer.ts` 的做法是拆成有序 entry、没改过的写 `original`。实测 26 个文件（文章 + 面经 + 说说）解析再序列化逐字节一致 —— 改这块之后要重跑这个校验。
3. **/admin 只能整页进入。** Swup 只替换容器内容，不会重新挂载 Astro 岛，SPA 导航进来会白屏。任何指向 `/admin` 的链接都要带 `data-no-swup`；后台内的链接同理。
4. **批量提交必须原子更新一次分支。** 前端队列可以混合文章、说说和更新日志，但 Worker 必须创建多个 blob、一个 tree、一个 commit，最后只 PATCH 一次 ref；禁止退化成循环调用 Contents API，否则会产生半批成功和重复构建。ref 冲突只自动重试一次。
   - **`mode` 决定撞名怎么办（2026-11-26）**：每个 item 可带 `mode: "create" | "update"`，缺省 `create`。
     `create` 在同名路径已存在时由 `resolveBatchPaths()` 追加 `-2`、`-3`（查的是完整仓库树 + 本批次内已占位）；
     `update` **必须原样覆盖那一个文件，绝不加后缀** —— 草稿箱里改一篇文章走的就是 update，
     加了后缀会在仓库里多出一份重复文件。校验层 `validateBatchItems()` 只认这两个值，其余归一到 `create`。
   - 改这块要同步两边：`cloudflare-worker/index.js`（服务端语义）与 `src/utils/editor/github-client.ts` 的 `BatchWriteItem`；
     旧的 Worker 收到 update 仍会加后缀，所以**前端与 Worker 必须同批上线**。
5. **后台主题仅在 .admin 作用域内覆盖令牌。** 独立页面默认浅色，顶栏切换昼夜并写入 localStorage.admin-theme。后台样式由 AdminApp 单独引入；登录页隐藏灵动岛。菜单直接进入列表，搜索仅过滤当前集合，不预读正文。

### 后台「草稿箱」= 待提交队列（2026-11-26 起）

站长改稿常常一次动好几篇，"点一次提交 = 一个 commit"太慢，所以后台的「提交」语义改成了**只入队**：

- 编辑器主按钮是「存入草稿箱」，不写仓库、不发请求，只把序列化后的 Markdown 连同 `collectionId / path / mode` 塞进队列（`src/utils/editor/batch-queue.ts`）。
- 队列存在 `localStorage`（key `jojo_admin_batch_queue`，上限 30 条），关标签页不丢；启动时把旧版的 `sessionStorage` 数据搬一次过来再清掉。
- 站内的说说抽屉（`MomentDrawer.svelte`）写的是**同一份队列**：抽屉里存进去的说说，会出现在后台右上角「待提交」里，可以一起提交。抽屉里唯一例外是**本地图片**——`File` 塞不进 localStorage，只能在点「存入草稿箱」时先上传（每张一次 blob 提交）；后台编辑器那边则是「带未上传图片时禁止入队」，两条路都通，别只测一条。
- 去重规则：`id` 相同必定是同一条；**路径去重只对 `update` 生效**。`create` 不能按路径合并，否则同一天的两条说说（服务端加后缀前路径相同）会被吃掉一条。
- 队列里点「提交全部」才真正写入：`writeBatch()` → Worker 造 blobs → 一个 tree → 一个 commit，commit message 形如 `chore(content): 批量提交 3 条内容（新建 1 / 更新 2）`。
- **删除仍走即时提交**（需要 sha，且通常只删一条，没必要排队）；这条边界写在 `AdminApp.svelte` 顶部注释里。

### 后台正文图片区（说说，2026-11-26）

说说的图片**不占 frontmatter**，存的是正文末尾一行一个 `![](assets/diary/xxx.webp)`（§5.19 的约定）。所以后台的「图片」不是表单字段，而是正文的一种形态：

- **配置驱动，不认集合 id。** `AdminCollection.mediaInBody = { uploadDir, refPrefix, max }` 有值才渲染图片区（`admin-collections.ts`）。通用层只问「这个集合有没有正文图片区」，以后别的集合要配图也只改配置表，别在组件里写 `collection.id === "moments"`。
- **`doc.body` 不再是双向绑定，是拼出来的。** 正文框绑 `bodyText`（拆掉图片行之后的纯文字），图片列表单独一份状态；点提交才 `syncBody()` → `joinBodyMedia(bodyText, urls)` 写回 `doc.body`。所以「提交」和「加入待提交」之前都必须先 `syncBody()`，漏一处就把图片写丢（队列存的是序列化后的文本）。
- **上传压在提交时，且严格串行。** GitHub 同分支不能并发提交，第二张起必然 422；中途取消编辑也不会在仓库留没人引用的图。带未上传图片时**禁止进待提交队列**（文件没法序列化），挡住并提示直接提交。
- **缩略图两套来源**：构建期就存在的图用 `import.meta.glob(..., { query: "?url", import: "default" })` 取真实地址；刚上传的图在这个映射里查不到，用本地 objectURL 顶着，刷新后显示「重新构建后可见」的占位卡 —— 不要用裂图假装加载失败。
- 拆分 / 拼装 / 拖动排序的纯函数都在 `src/utils/moment-media.ts`（`splitMomentMedia` / `joinBodyMedia` / `moveMediaItem` / `isRepoMediaUrl`），有 8 条单测：`pnpm test:media`。**别在组件里各写一套正则。**
- 拖动排序的语义是「占用目标位置」（`moveMediaItem` 直接 `splice(to, 0, moved)`），不是「插到目标之前」—— 后者永远挪不到最后一位。抽屉那份旧实现是「插到之前」，改它之前先想清楚。

### 编辑按钮的显隐

`MomentCard.astro` 里那组按钮默认 `display:none`，靠 `<html class="is-editor">` 打开（登录成功时由 `editor-store` 的 `syncDocumentFlag` 加上）。**祖先选择器必须包 `:global()`**，否则 Astro 会把前缀优化掉，见 §15。

### 删除的二次确认

卡片上点垃圾桶不会直接删，而是打开抽屉、底部按钮变成「确认删除？」，再点一次才提交（`editor-ui.ts` 的 `momentIntent`）。误触代价不对等，宁可多点一步。

### 排障

| 现象 | 原因 |
|------|------|
| 点登录提示「登录服务未部署」 | Worker 没部署，或 Route `jojocode.cn/api/*` 没加/加错 |
| 首页统计/日历空白但页面正常 | Route 配成了 `jojocode.cn/api/*`，把静态 /api/*.json 也吞了 → 拆成 /api/auth/* 与 /api/github/* |
| 整站 404 且提示只接管 /api/auth/* | Route 被配成了 `jojocode.cn/*` |
| 点登录提示「还没配 GitHub OAuth」 | Worker 缺 `GITHUB_CLIENT_ID` / `GITHUB_CLIENT_SECRET` |
| GitHub 报 `redirect_uri_mismatch` | OAuth App 的 Callback URL 必须是 `https://jojocode.cn/api/auth/callback`，一字不差 |
| 回跳后仍是未登录 | Cookie 没写进去：必须 HTTPS 访问；用 workers.dev 测试域名登录但 callback 配的是正式域名也会这样 |
| 后台列表提示 `/api/github/*` 返回 404 | Cloudflare Worker 还没部署含 `GET /api/github/tree` 的最新版；重新发布仓库 `cloudflare-worker/index.js`，并确认 `jojocode.cn/api/github/*` Route |
| 「我的状态」提示 `/api/private/*` 返回 404 | **另一条 Route**：`jojocode.cn/api/private/*` 没加，或 Worker 没重新部署（旧版没有私有通道）。curl `https://jojocode.cn/api/private/tree` 若返回站点的 HTML 404 页（而非 JSON），就是请求根本没进 Worker |
| 提示「不是站长」 | 登录的 GitHub 账号不是 `flowersoul999`（判定在服务端，前端改不了） |

完整操作步骤见 `docs/deploy-github-pages.md` 第七节。

### 私有通道：「我的状态」（2026-11-24）

`/admin` 左侧的「状态」每天记一组照片，**数据不在博客仓库里**，而在独立的私有仓库
（默认 `flowersoul999/afterglow-private`）。原因很直接：主仓 `afterglow` 是公开的，
照片 commit 进去就等于公开；站点不渲染只是「藏起来」，不是「藏得住」。

```
AdminStatusBoard.svelte
  ├─ GET  /api/private/tree?path=status      列日期（一天一个 json）
  ├─ GET  /api/private/file?path=status/x.json
  ├─ PUT  /api/private/file                  写记录
  ├─ PUT  /api/private/blob                  传照片（原图 1600 + 缩略图 480）
  └─ GET  /api/private/raw?path=...          <img src> 直接吃，同源 Cookie 鉴权
        ↓ Worker 用 PRIVATE_TOKEN（fine-grained PAT）访问私有仓库
status/<YYYY-MM-DD>.json  { "date": "...", "photos": ["assets/2026-11/xxx.webp"] }
```

**为什么不用现有 OAuth token**：scope 是 `public_repo`，碰不到私有仓库；提到 `repo`
等于把账号下**所有**私有仓库的读写权塞进一个 Cookie。所以单独一枚只授权这一个仓库
Contents 读写的 fine-grained PAT，放 Worker Secret，登录链路一个字都不用改。

**部署（三步，都需手动）**：
1. GitHub 建私有仓库 `afterglow-private`（空仓库即可，目录会自己建）；
2. Settings → Developer settings → Fine-grained tokens：Repository access 只勾这一个仓库，
   Permissions → Contents = Read and write，生成后复制 `github_pat_...`；
3. Cloudflare Worker → Settings → Variables and Secrets 加 Secret `PRIVATE_TOKEN`；
   Settings → Triggers → Routes **再加一条** `jojocode.cn/api/private/*`（少了它整块面板 404）；
   然后把新的 `cloudflare-worker/index.js` 全文重新粘一遍并 Deploy。
   可选变量：`PRIVATE_REPO_OWNER` / `PRIVATE_REPO_NAME` / `PRIVATE_BRANCH`（换仓库不用改代码）。

**四个坑**：
- **上传必须串行。** GitHub 不支持对同一分支并发提交，第二张起必然 422。`addPhotos` 是
  `for...of` 里 `await`，别改成 `Promise.all`。每传完一张写一次 json，中途失败只丢后面的。
- **`dayKey()` 必须用本地时区。** `toISOString().slice(0,10)` 是 UTC，中国时区晚上 8 点后
  会算成第二天，睡前拍的照片就记到明天去了。
- **`/raw` 要给 `immutable` 长缓存。** 私有图片每次过 Worker 转发，没缓存的话时间轴一天八张
  图就是八次跨洋请求。文件名带时间戳 + 随机串、内容不变，缓存是安全的。
- **不注册 content collection。** 状态没有公开页面，`src/content.config.ts` 里没有 `status`，
  `.gitignore` 也不用加白名单 —— 它压根不经过 `src/content/`。

**排障**：提示「私有仓库还没配 PRIVATE_TOKEN」= 第 3 步没做；面板报 404 = Route 少一条
（2026-11-26 起文案会直接写出出错路径 `/api/private/*`，与内容通道 `/api/github/*` 分开说 ——
两条通道在 Cloudflare 上是**两条独立 Route**，缺哪条只影响哪一块面板）；
报 403「只有站长能访问私有内容」= 登录的 GitHub 账号不是站长；图片全是裂图 = PAT 少了
Contents 权限，或者 `PRIVATE_TOKEN` 过期（fine-grained PAT 有有效期）。

---

## 25. 微信/QQ 对话式说说（2026-11-06）

`plug-in/AstrBot/astrbot_plugin_blog_writer/` 的 BlogWriter 支持微信 ClawBot 和 NapCat QQ 好友私聊自然对话发布说说：

- 第一条普通文字开启草稿，后续文字/图片追加；“预览”“重写：内容”“撤销上一条”用于编辑；“发布”才调用 GitHub API。
- 自动开稿只接受 `weixin_oc` 或 `aiocqhttp`，且 `unified_msg_origin` 明确包含 `FriendMessage` 或 `PrivateMessage` 的事件。群聊、QQ 官方机器人、其他平台和来源不明事件不得自动开稿。
- `/动态`、`/发布`、`/取消`、`/状态` 等旧命令保持兼容。
- 空参数 `/动态` 进入逐步向导：标题（可跳过）→ 正文（必填）→ 心情（编号或自由输入）→ 普通标签（可跳过）→ 图片（可多张，完成/跳过）→ 发布时间（跳过=当下）→ 预览确认。`tags[0]` 必须是心情，普通标签从第二项开始；向导未完成时禁止提前发布。
- 未配置图床时，本次会话的全部图片必须批量写入同一个 Git tree 和 commit，只更新一次分支引用；禁止每张图片并发创建提交，否则第二张起会因非快进更新返回 GitHub HTTP 422。
- 提交 GitHub 只会触发 GitHub Actions 构建；机器人不得声称网站已部署完成。
- 插件目录被主仓 gitignore：改完要运行插件完整 unittest、使用 Python `zipfile` 重打 `plug-in/AstrBot/打包/astrbot_plugin_blog_writer-v1.0.0.zip`，并自行另存备份。
- 适配说明以 `plug-in/AstrBot/astrbot_plugin_blog_writer/README.md` 和 `安装说明.md` 为准；部署目标是 GitHub Pages，不是残留文档中的 EdgeOne Pages。

### 米塔写作互动（2026-12-08，插件 v1.0.66）

- 帮助短版和详细版使用米塔口吻，不加角色手札标题；写作开稿、追加、收图、重写、撤销、预览、取消、状态和提交反馈同步调整，称呼统一为「你」。
- 已授权的微信 ClawBot / NapCat QQ 好友私聊支持纯文字「不知道写什么」「随便问问我」「谢谢米塔」「写完啦」（兼容结尾常用标点）。前三句只回应；「写完啦」仅预览当前动态，没有草稿时提示先开稿。互动不入正文、不改撤销历史、不推进向导、不调用提交；向导必须完成后显式发布。
- 互动不接管群聊、其他平台、其他类型会话，以及携带图片/视频或微信原始媒体的消息。互动短语需要作为正文保存时，用带参数的 /动态 或对话草稿的「重写：正文」。继续保留白名单和事件传播拦截。
- 提交结果只写「已提交，正在构建」，不宣称网站已部署。插件完整 unittest 当前为 172 项；使用 Python zipfile 打包中文文件名，产物位于 plug-in/AstrBot/打包/，备份放其备份子目录，更新运行中的插件后需重载。

### 微信表情与动图（2026-12-08，插件 v1.0.67）

- 微信正文优先读 raw_message.item_list 的 text_item 与 Plain 组件，保留 Unicode 组合表情、肤色和微信自带表情名称；原生微信图标不做近似替换。extract_tags 必须排除 #️⃣ / #⃣ 键帽表情。
- 非向导动态中同条媒体附言也要入正文，撤销历史按文字、媒体顺序记录。File 组件以原文件名识别 GIF 等图片，URL 后缀检查只看路径、不含查询参数；支持已有资源地址的 sticker/emoji/mface 组件。raw file_item 只接收明确的图片文件名，不误收 PDF 等附件。
- 上传命名按文件头纠正扩展名，GIF 原字节保留，不转码为静态图片。微信原始图片文件支持 CDN 加密参数兜底；腾讯接口未交付的原生表情包不能恢复，说明中提示保存后发 GIF 文件。当前完整 unittest 181 项，安装包及独立备份均已生成，重载前先处理内存草稿。

### 机器人更新与收尾（2026-12-08）

- 最新插件 v1.0.67 已通过本地与服务器容器各 181 项 unittest；生产构建、类型检查和 Biome 检查通过。此前并行开发中的首页缺失依赖/翻译键已补齐，格式问题已修复，其他功能改动留给原会话提交。
- 按部署手册同时同步 /opt/astrbot/data/plugins/astrbot_plugin_blog_writer 与 /opt/astrbot/plugins/astrbot_plugin_blog_writer，旧版备份在 /opt/astrbot/backup/blogwriter-before-1.0.67-20261208-ETnWuj；配置文件校验值在替换前后保持一致。主仓按约定不包含插件本体，只提交本次规范和更新记录。
