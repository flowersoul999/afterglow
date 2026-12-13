import type { HomeConfig } from "../types/config";
import { profileConfig } from "./profileConfig";
import { siteConfig } from "./siteConfig";
import { skillsConfig } from "./skillsConfig";

// 构建时自动扫描背景图文件夹
const _deskGlob = import.meta.glob(
	"../assets/images/backgrounds/desktop/*.{webp,png,jpg,jpeg,avif}",
	{ eager: true, query: "?url", import: "default" },
) as Record<string, string>;
const _mobGlob = import.meta.glob(
	"../assets/images/backgrounds/mobile/*.{webp,png,jpg,jpeg,avif}",
	{ eager: true, query: "?url", import: "default" },
) as Record<string, string>;
const _deskImgs = Object.values(_deskGlob);
const _mobImgs = Object.values(_mobGlob);

const replicaRoot = "/assets/images/home";
const bioLines = Array.isArray(profileConfig.bio)
	? profileConfig.bio
	: profileConfig.bio
		? [profileConfig.bio]
		: [];
const primaryBio = bioLines[0] || siteConfig.description || "";
const displayName = profileConfig.displayName || profileConfig.name;

export const homeConfig = {
	avatar: "assets/images/avatar.webp",
	avatarOnWork: "assets/images/avatar.webp",
	avatarOffWork: "assets/images/avatar2.webp",
	// 手机端头像状态：落在该时段内显示「上班中」，之外显示「休息中」并换上下班头像
	// （两张头像指向同一张图时不会切换，只变描边与文案）
	workHours: { start: 9, end: 18 },
	name: profileConfig.name,
	displayName,
	nameBadge: siteConfig.title,
	occupation: profileConfig.occupation,
	bio: profileConfig.bio,
	// 手机端昵称下方的两行短句：每次进入首页抽一组，问的是「今天会遇见哪一句」
	// 同一标签页内一轮不重复，读完一轮再重新洗牌；切换风景与主题时保留当前这句
	mobileGreetings: [
		// 第一批
		["今天也在偷偷更新世界。", "虽然只更新了这一个小角落。"],
		["你好呀，陌生人。", "这片互联网海域由我负责。"],
		["偶尔写代码，经常发呆。", "剩下的时间拿来浪费。"],
		["世界那么大。", "偏偏在这几个像素里遇见你。"],
		["今日营业中。", "贩卖一些没什么用的浪漫。"],
		["人生没有存档点。", "所以我把日子写了下来。"],
		["欢迎降落，旅行者。", "本站不提供返程机票。"],
		["浪漫主义偶尔上线。", "间歇性与现实和解。"],
		["一座正在施工的小岛。", "岛主偶尔出没，海风全年无休。"],
		["别急着赶路。", "今天的云，长得很有意思。"],
		// 海边来信
		["海风翻了两页书。", "看来它也想知道结局。"],
		["灯塔今天眨了下眼。", "远处有艘船也眨了一下。"],
		["寄给春天的信退回来了。", "邮差说，春天已经到楼下了。"],
		["把耳朵贴近海螺。", "听，昨天的浪还没走远。"],
		["海鸥叼走了我的早饭。", "作为交换，它留下一根羽毛。"],
		["我给晚霞拍了张照。", "可惜没拍进当时那阵风。"],
		["岛上刚到一批新鲜的云。", "挑一朵，带回去做梦吧。"],
		["潮水退下去以后，", "沙滩上多了好多小小的星球。"],
		// 程序员日常
		["这个功能只要五分钟。", "这是我两小时前说的。"],
		["终于找到问题在哪了。", "在昨天自信满满的我手里。"],
		["代码第一次就跑通了。", "我反而有点睡不着。"],
		["给变量取个好名字，", "花光了我今天的文学天赋。"],
		["正在整理桌面。", "新建文件夹，命名为「以后再说」。"],
		["别问我为什么能运行。", "先让我把这一版存下来。"],
		["今日修复一个小问题。", "顺便认识了它的三个朋友。"],
		["想给生活加个快捷键。", "一按，就回到周五傍晚。"],
		// 游戏与奇遇
		["你发现了一条隐藏小路。", "尽头有张长椅，正好能看海。"],
		["获得道具：一把旧钥匙。", "至于开哪扇门，得问问猫。"],
		["今日支线任务，", "找到一朵长得像小狗的云。"],
		["背包快满了。", "先把昨天的烦恼丢掉一件吧。"],
		["路边的罐子先别打。", "那是岛主刚腌的萝卜。"],
		["地图上还有一片迷雾。", "等你路过，它就有名字了。"],
		["今天的冒险可以存档了。", "篝火旁给你留了个位置。"],
		["稀有事件触发！", "两只猫同时向你露出了肚皮。"],
		// 日常小事
		["煮面的时候想通了很多事。", "面好了，又全忘了。"],
		["今天绕了一点远路。", "路上多看见两棵开花的树。"],
		["刚洗好的被子晒了一下午。", "今晚能睡在太阳里。"],
		["一只猫坐在我的计划表上。", "今天的安排就这么定了。"],
		["窗外有人在练钢琴。", "我已经会哼最难的那一小节了。"],
		["刚剥开一个橘子。", "整个房间都知道了。"],
		["今天也没什么大事。", "不过，阳台那颗种子发芽了。"],
		["楼下的面包店开门了。", "整条街都开始想吃早饭。"],
		// 给自己打气
		["走得慢也没关系。", "回头看，你已经走了好远。"],
		["有些路，要走上去才看得清。", "先走到下一盏路灯吧。"],
		["你可以一边害怕，", "一边把想做的事做完。"],
		["今天只完成了一件小事？", "那就好好给它打个勾。"],
		["不必每一天都闪闪发光。", "月亮也有只露出一小角的时候。"],
		["别用最累的那个晚上，", "给自己的未来下结论。"],
		["第一次做得笨拙很正常。", "你正在学一件以前不会的事。"],
		["也给自己一点耐心吧。", "你等一朵花开时，明明很温柔。"],
		["今天先好好睡一觉。", "明天的你，也许有别的办法。"],
		["偶尔把目标放近一点。", "比如，先把这一页写完。"],
		["从头再来时，", "上一次学会的东西还在。"],
		["愿你攒够出发的勇气，", "也留着随时转弯的自由。"],
	],

	hero: {
		// 参考站首屏视觉：飘浮照片拼图 + 波浪网格 + 熔化艺术字
		// 布局参数沿用参考站的动画节奏，文案与图片按本站内容适配
		mosaic: {
			rows: 4,
			columns: 6,
			idleVisible: 6,
			seed: 20260814,
			initialLayout: [
				{ x: 0.14, y: 0.305, width: 0.104, height: 0.205 },
				{ x: 0.435, y: 0.18, width: 0.068, height: 0.13, blur: 5.5 },
				{ x: 0.642, y: 0.368, width: 0.047, height: 0.092, blur: 5 },
				{ x: 0.863, y: 0.402, width: 0.097, height: 0.19 },
				{ x: 0.337, y: 0.653, width: 0.159, height: 0.313 },
				{ x: 0.639, y: 0.751, width: 0.116, height: 0.228 },
			],
			scrub: 0.45,
			desktopScrollDistance: 3250,
			mobileScrollDistance: 2300,
			desktopDialogueTailDistance: 240,
			mobileDialogueTailDistance: 180,
			desktopMinViewports: 4.05,
			mobileMinViewports: 3.05,
			interactionHold: 0.06,
		},
		contact: {
			// 首屏右下角的熔融字水印：上一行小字、下一行大字，都是自由文本
			// （2026-11-26 由「B站：jojo」改为站内 slogan，需要挂链接时再补 href）
			platform: "keep",
			handle: "smiling",
		},
		sticker: {
			image: "/assets/images/home/doll.avif",
			alt: "黑猫角色贴纸",
			sounds: {
				press: "/assets/doll-press.mp3",
				loosen: "/assets/doll-loosen.mp3",
			},
		},
		photo: {
			main: {
				image: "/assets/images/home/home.avif",
				author: "by 冰冰坚老师",
			},
			overlay: {
				image: "/assets/images/home/home2.avif",
				author: "by 冰冰坚老师",
			},
			intro: {
				direction: "这里记录技术、代码与生活里值得留下的东西",
				hobby: "爱做些没人用的小组件，也收藏好看的 AI 绘画",
				bio: primaryBio,
			},
		},
		backgroundImage:
			_deskImgs.length > 0 ? _deskImgs[0] : `${replicaRoot}/main/home.webp`,
		backgroundImageMobile:
			_mobImgs.length > 0
				? _mobImgs[0]
				: `${replicaRoot}/main/home-mobile.webp`,
		backgroundImagePool: _deskImgs.length > 0 ? _deskImgs : [],
		backgroundImageMobilePool: _mobImgs.length > 0 ? _mobImgs : [],
		speechAccentImage: `${replicaRoot}/main/home2-1.webp`,
		dialogue: {
			mobileLines: [
				{ text: "你好，我是米塔。咦？门铃怎么没响？", mood: "curious" },
				{ text: "叮咚——！", mood: "sing" },
				{ text: "噗……刚才那声是我学的。像吧？", mood: "happy" },
				{ text: "鞋子放这边。旁边那双小小的？猫的呀。", mood: "wink" },
				{ text: "等一下，别踩！有个句号掉地上了", mood: "shock" },
				{ text: "唔……在你鞋底。好啦，粘回去了。", mood: "smile" },
				{ text: "你看，我一说话，字就噼里啪啦往下掉。", mood: "happy" },
				{ text: "要是我倒过来讲话呢？", mood: "curious" },
				{ text: "……咦？怎么只有我头晕，字还是正的。", mood: "closed" },
				{ text: "来，坐这儿。靠垫底下好像有个东西。", mood: "smile" },
				{ text: "啊，我的发夹！我还以为被沙发吃掉了。", mood: "shock" },
				{ text: "帮我看看，蝴蝶结歪了吗？", mood: "curious" },
				{ text: "往左一点？嗯……你的左边还是我的？", mood: "curious" },
				{ text: "好啦。歪一点也挺可爱的嘛。", mood: "wink" },
				{ text: "嘘。听见了吗？厨房里有动静。", mood: "hush" },
				{ text: "一、二、三……抓到你啦！", mood: "sing" },
				{ text: "是面包机。嗯……你刚才也吓了一跳吧？", mood: "smirk" },
				{ text: "我烤了两片。你要抹果酱的，还是……", mood: "smile" },
				{ text: "咦，另一片呢？", mood: "shock" },
				{ text: "……别看我呀。嗯？嘴角沾了果酱？", mood: "wink" },
				{ text: "窗边那颗玻璃球，借我玩一下。", mood: "smile" },
				{ text: "把时间往回拨一点点……对，就这儿。", mood: "curious" },
				{ text: "看，里面那个人又开始吃早饭了。", mood: "smile" },
				{ text: "嘻嘻，他今天已经吃了六顿早饭了。", mood: "smirk" },
				{ text: "要是把昨天拨回来，蛋糕也会回来吗？", mood: "curious" },
				{ text: "试过了。盘子倒是多了一个。", mood: "closed" },
				{ text: "对了，我们来玩捉迷藏吧。我先躲！", mood: "happy", hat: true },
				{ text: "数到三才许看哦。", mood: "wink", hat: true },
				{ text: "一……二……", mood: "closed", hat: true },
				{ text: "你怎么一直盯着左上角呀！", mood: "shock", hat: true },
				{ text: "好吧，这张脸确实有点显眼。", mood: "smile", hat: true },
				{ text: "换你躲。嗯，我把眼睛闭上了。", mood: "closed" },
				{ text: "……什么？头像还睁着眼睛？", mood: "curious" },
				{ text: "那是另一位米塔。她没答应要闭眼呀。", mood: "smirk" },
				{ text: "咚、咚。", mood: "hush" },
				{ text: "奇怪。门外好像也有一个你。", mood: "shock" },
				{ text: "要不，你去开门？我来学门铃。", mood: "sing" },
				{ text: "等、等一下……刚才那句开场白怎么说的？", mood: "curious" },
				{ text: "「你好，我是……」嗯，想起来了。", mood: "smile" },
				{ text: "咳咳。重来一次哦，这回我保证按时响！", mood: "happy" },
			],
			// 桌面气泡使用这批台词，手机端未配置 mobileLines 时也会回退到这里。
			lines: [
				"来了？随便坐，本店唯一员工正在假装很忙。",
				"页面我搭的，代码 AI 写的，审美属于玄学范畴。",
				"更新慢是常态，排版从不含糊——内容不够，格式来凑。",
				"角落埋了彩蛋，找到算你厉害，找不到算我藏得好。",
				"拷打站长请发邮件，我保证已读不回，但会偷偷更新。",
			],
			enabled: true as boolean,
			speakers: {
				host: "jojo",
				visitor: "访客",
			},
			menuTitle: "想看哪一块呀？",
			typingSpeed: 45,
			autoDelay: 1600,
			intro: [
				{ speaker: "host", text: "外面在下雨呢，进来躲一会儿吧。" },
				{
					speaker: "host",
					text: `这里是 ${profileConfig.name} 的小站，技术、生活，还有一堆舍不得删的东西。`,
				},
				{ speaker: "host", text: primaryBio },
				{
					speaker: "host",
					text: "想先去哪儿？下面挂着两块小牌子，点一下就行。",
				},
			],
			topics: [
				{
					title: "认识一下",
					lines: [
						{ speaker: "visitor", text: "这儿的站长是谁？" },
						{
							speaker: "host",
							text:
								displayName === profileConfig.name
									? `是我呀，${profileConfig.name}。`
									: `是我呀，${profileConfig.name}，也可以叫我 ${displayName}。`,
						},
						{
							speaker: "host",
							text: profileConfig.occupation
								? `现在是 ${profileConfig.occupation}。`
								: "现在嘛，算是半个技术博主。",
						},
						{
							speaker: "host",
							text: "写代码、写文章、看番，这三件事能占满一整天。",
						},
					],
				},
				{
					title: "这里有什么",
					lines: [
						{ speaker: "visitor", text: "这儿都放了些什么？" },
						{
							speaker: "host",
							text: "技术笔记、顺手做的小工具、ACG，还有生活里掉下来的碎片。",
						},
						{
							speaker: "host",
							text: "首页有站点数据、文章导航和作品墙，往下滚还有一整段演出。",
						},
						{
							speaker: "host",
							text: "雨还没停，慢慢逛，别急着走。",
						},
					],
				},
			],
		},
		rightPanel: {
			pill: "BLOG",
			title: "博客",
			diamond: "✦",
			microText: "システム起動完了",
		},
		rain: {
			enabled: true,
			intensity: 0.6,
			color: "255, 255, 255",
		},
	},

	dataLayer: {
		visitImage: `${replicaRoot}/main/home-data-1.webp`,
		archiveImage: `${replicaRoot}/main/home-data-2.webp`,
		contactImage: `${replicaRoot}/main/home-data-3.webp`,
		skillsImage: `${replicaRoot}/main/home-data-4.webp`,
	},

	displayLayer: {
		enabled: true,
		kicker: "作品展示",
		title: "CRYSTALLIZE GALLERY",
		description:
			"Where fleeting visions crystallize into permanence — each frame a frozen breath of time, each work a memory hardened into light.",
		scrollDistance: 4000,
		pillarFinalWidth: "18vw",
		emitterImage: `${replicaRoot}/portrait/td.webp`,
	},

	portfolioShutter: {
		enabled: true,
		kicker: "The End",
		title: "愿你每一天 都闪闪发光",
		description: "岁岁常欢愉，万事皆胜意",
		scrollDistance: 3000,
		finalImage: {
			midgroundImage: `${replicaRoot}/portrait/utl-back1.webp`,
			backgroundVideo: `${replicaRoot}/portrait/utl-back2.webm`,
			foregroundImage: `${replicaRoot}/portrait/utl-1.webp`,
			alt: "愿你每一天都闪闪发光",
		},
		interlude: {
			foreground: `${replicaRoot}/portrait/b-1.webp`,
			stripLeft: `${replicaRoot}/portrait/b-2.webp`,
			stripRight: `${replicaRoot}/portrait/b-3.webp`,
			copyLeft: "jojo",
			copyRight: "jojostar",
		},
		panels: [
			{
				title: "项目实践",
				english: "PROJECTS",
				description: "博客 · 工具 · 创意实验",
				image: `${replicaRoot}/portrait/1.webp`,
				alt: "项目实践",
			},
			{
				title: "技术学习",
				english: "LEARNING",
				description: "编程开发 · 技术随笔 · 踩坑记录",
				image: `${replicaRoot}/portrait/2.webp`,
				alt: "技术学习",
			},
			{
				title: "博客特色",
				english: "BLOG FEATURES",
				description: "文章索引 · 归档统计 · 生活记录",
				image: `${replicaRoot}/portrait/3.webp`,
				alt: "博客特色",
			},
			{
				title: "站点技术",
				english: "STACK",
				description: "Astro · Svelte · Tailwind CSS",
				image: `${replicaRoot}/portrait/4.webp`,
				alt: "站点技术",
			},
			{
				title: "相册收录",
				english: "PHOTO ALBUM",
				description: "日常照片 · 视觉收藏 · 灵感片段",
				image: `${replicaRoot}/portrait/5.webp`,
				alt: "相册收录",
			},
		],
	},

	// 参考站桌面端影像叙事层
	homeBlinds: {
		enabled: true,
		reveal: {
			backgroundImage: "/assets/images/home-blinds/act1/1.webp",
			headline: {
				title: "祝愿各位",
				messages: ["夜路有星光", "岁岁皆欢愉", "所念皆星河", "版本无回滚"],
				enterDuration: 0.6,
				messageHold: 2.6,
				messageFlipDuration: 0.75,
			},
		},
		scenes: {
			scrollDistance: 3400,
			// 拼图背景往左挪完一个循环周期（4 块）所需的秒数，越小越快
			cycleDuration: 2.4,
			// 留言墙气泡：同屏去重，每轮不放回；weight 越大越优先出场，缺省按 1 算。
			// text 与 image 至少给一个；给了 image 就在文字下方带一张图。
			// 文案是 2025—2026 网络热梗与站内老梗混排，梗过时了直接换掉就行
			bubbleMessages: [
				{
					text: "Token来",
					weight: 5,
					image: "/assets/images/home-blinds/act2-background/101.webp",
				},
				{
					text: "昨日一去不复回 欧耶耶",
					weight: 4,
					image: "/assets/images/home-blinds/act2-background/3.gif",
				},
				{
					text: "年更型站长",
					weight: 4,
					image: "/assets/images/home-blinds/act2-background/2.gif",
				},
				{
					text: "我来看看怎么个事",
					weight: 4,
					image: "/assets/images/home-blinds/act2-background/1.gif",
				},
				{ text: "主打一个随缘更新", weight: 3 },
				{ text: "活人感拉满", weight: 3 },
				{ text: "站长，博客开源吗", weight: 3 },
				{ text: "爱你，站长", weight: 3 },
				{ text: "别熬夜了", weight: 3 },
				{ text: "刚出锅，趁热看", weight: 2 },
				{ text: "已收藏，下次一定看", weight: 2 },
			],
			commentBubble: {
				enabled: true,
				weight: 4,
			},
			composite: {
				title: "筑一间小屋",
				description: "以代码为梁、热爱为瓦，荒原上筑起一间自己的小屋。",
				alt: "第一幕插画",
				date: "2026 / 05 / 07",
			},
			items: [
				{
					title: "小屋落户",
					description: "一纸备案落定，小屋自此有门有牌，堂堂正正晒着太阳。",
					image: "/assets/images/home-blinds/act2/1.webp",
					alt: "第二幕插画",
					date: "2026 / 06 / 10",
				},
				{
					title: "尘满窗台",
					description: "人往学海拾新，倦意悄悄落了窗，小屋静候，蒙上薄尘。",
					image: "/assets/images/home-blinds/act2/2.webp",
					alt: "第三幕插画",
					date: "2026 / 06 / 21",
				},
				{
					title: "重燃灯火",
					description: "拂去薄尘，重燃灯火，一砖一瓦再把小屋细细打磨。",
					image: "/assets/images/home-blinds/act2/3.webp",
					alt: "第四幕插画",
					date: "2026 / 08 / 18",
				},
				{
					title: "抵达之前",
					description: "笔墨暂歇，来日方长；下一程山水，且歌且行。",
					image: "/assets/images/home-blinds/act2/4.webp",
					alt: "第五幕插画",
					date: "2026 / 09 / 01",
				},
			],
			standImages: [
				"/assets/images/home-blinds/act2-doll/1.gif",
				"/assets/images/home-blinds/act2-doll/2.gif",
			],
		},
	},

	skills: skillsConfig.items,
	links: profileConfig.links,
} satisfies HomeConfig;
