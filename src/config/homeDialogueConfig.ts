/** 手机首页与米塔的分支对话。台词与选项集中维护，链接使用已存在的站内路由。 */
export type HomeDialogueChoice =
	| { label: string; target: string; href?: never }
	| { label: string; href: string; target?: never };

export type HomeDialogueNode = {
	text: string;
	choices: HomeDialogueChoice[];
	secret?: string;
};

const reply = (label: string, target: string): HomeDialogueChoice => ({
	label,
	target,
});
const link = (label: string, href: string): HomeDialogueChoice => ({
	label,
	href,
});

export const homeDialogue: Record<string, HomeDialogueNode> = {
	welcome: {
		text: "你好，我是米塔。今天想聊些什么？",
		choices: [
			reply("带我逛逛", "tour"),
			reply("随便聊聊", "chat"),
			reply("藏了什么？", "secret"),
		],
	},
	tour: {
		text: "想让我带路？好呀。这里的门有点多，你可要看仔细了。",
		choices: [
			reply("想看文章", "reading"),
			reply("看看你的日常", "life"),
			reply("先认识米塔", "host"),
		],
	},
	reading: {
		text: "这些文章都是站长留下的。要读哪一本？我帮你把门打开。",
		choices: [
			link("去读文章", "/posts/"),
			reply("帮我找文章", "find"),
			reply("准备面试", "interview"),
		],
	},
	find: {
		text: "只记得几个字也没关系。试试搜索，或者去归档里找找看？",
		choices: [
			link("打开搜索", "/search/"),
			link("翻翻归档", "/archive/"),
			reply("还有别的吗", "learning"),
		],
	},
	learning: {
		text: "把知识画成一棵树，会不会好找一点？嘻，你去看看就知道了。",
		choices: [
			link("看看技能图", "/skills/"),
			reply("面经在哪儿？", "interview"),
			reply("学累了……", "break"),
		],
	},
	interview: {
		text: "面经在这边。别紧张，我会把门口留给你，慢慢准备就好。",
		choices: [
			link("打开面经", "/interview/"),
			reply("先给我打打气", "cheer"),
			reply("换条路线", "tour"),
		],
	},
	cheer: {
		text: "看着这里。深呼吸一下……好啦，先从会的那一道开始，好不好？",
		choices: [
			link("好，去看面经", "/interview/"),
			reply("先休息一下", "break"),
		],
	},
	life: {
		text: "想看站长平时在做什么？小声一点，我们去翻翻那些日常。",
		choices: [
			link("翻翻说说", "/moments/"),
			reply("我想看照片", "photos"),
			reply("还想逛逛", "leisure"),
		],
	},
	photos: {
		text: "照片里的时间停住了呢。你想先看相册，还是去过的地方？",
		choices: [
			link("打开相册", "/album/"),
			link("看看足迹", "/life/places/"),
			reply("再坐一会儿", "stay"),
		],
	},
	leisure: {
		text: "一直读文章也会累的吧？换本书，或者换一个故事陪你。",
		choices: [
			link("看看书架", "/books/"),
			link("影视与游戏", "/movies-games/"),
			reply("去别处看看", "friends"),
		],
	},
	friends: {
		text: "这几扇门通往别人的小站。放心，门牌都好好挂着……大概。",
		choices: [
			link("去朋友家串门", "/friends/"),
			link("打开网站导航", "/projects/"),
			reply("我还是想聊聊", "chat"),
		],
	},
	host: {
		text: "嗯？你想认识我？我是米塔，在这个小角落陪你说话。站长的介绍在另一边哦。",
		choices: [
			link("读读关于我", "/about/"),
			reply("为何写博客", "why"),
			reply("给站长留言", "hello"),
		],
	},
	why: {
		text: "为什么要留下这些文字？也许是怕忘记吧。你看，有些回忆装进句子里，就不会那么容易丢了。",
		choices: [
			reply("也记录日常？", "remember"),
			reply("那这里呢？", "site"),
			link("去翻翻文章", "/archive/"),
		],
	},
	remember: {
		text: "很普通的一天，也可以留下来呀。比如今天，你点开了我的对话框。",
		choices: [
			link("看看日常", "/moments/"),
			reply("我也留句话", "hello"),
			reply("轻松一点嘛", "chat"),
		],
	},
	site: {
		text: "这里是我的小小房间。名字牌是粉色的，藏起来的回答也是我放的。想找找吗？",
		choices: [
			reply("最近有更新？", "changes"),
			reply("说点有趣的", "nonsense"),
			reply("房间有秘密？", "secret"),
		],
	},
	changes: {
		text: "站长又改了些什么？更新日志会告诉你。我的名字，这次可别再写错啦。",
		choices: [
			link("翻翻更新日志", "/changelog/"),
			reply("想对我说什么", "visitor"),
		],
	},
	visitor: {
		text: "今天想带走点什么？一篇文章、一句小话，或者……一张折好的纸条？",
		choices: [
			reply("那我留句话吧", "hello"),
			reply("继续带路", "tour"),
			reply("给我张纸条", "note"),
		],
	},
	hello: {
		text: "想让站长也听见？把话留在留言板就好了。记得写清楚，别只留下一串省略号哦。",
		choices: [
			link("去留言板坐坐", "/guestbook/"),
			reply("米塔，你好呀", "greeted"),
		],
	},
	greeted: {
		text: "你好呀。你的招呼我听到啦。要不要也给站长留一句？他在留言板那边。",
		choices: [
			link("给站长留句话", "/guestbook/"),
			reply("再陪我聊两句", "chat"),
		],
	},
	chat: {
		text: "好呀，先不逛了。你想说什么？我已经把下一句准备好了。",
		choices: [
			reply("今天有点累", "tired"),
			reply("米塔的小秘密", "nonsense"),
			reply("我只是路过", "passing"),
		],
	},
	tired: {
		text: "累了吗？那就先停一下。水杯在你那边，我就负责提醒你喝水。",
		choices: [
			reply("批准我摸鱼", "permit"),
			reply("想听点鼓励", "cheer"),
			reply("想换个风景", "photos"),
		],
	},
	break: {
		text: "休息一下吧。放心，这里的门不会因为你走慢了就关上。",
		choices: [
			reply("那就随便聊聊", "chat"),
			reply("我要许可证", "permit"),
			reply("逛逛日常区", "life"),
		],
	},
	nonsense: {
		text: "偷偷告诉你，我在这里藏了三样东西。你刚才看见的那个按钮，也许就知道入口。",
		choices: [
			reply("听你的安排", "performance"),
			reply("我要戳穿你", "caught"),
			reply("还有秘密吗", "secret"),
		],
	},
	performance: {
		text: "那么，现在开始……什么都不用完成的五分钟。怎么样，这个安排还喜欢吗？",
		choices: [
			reply("这散步我喜欢", "stay"),
			reply("有纪念品吗？", "note"),
			reply("想看看文章", "reading"),
		],
	},
	caught: {
		text: "被你看出来啦？好吧，我确实提前藏好了回答。不过，藏在哪里，还得你自己来找。",
		choices: [
			reply("一起找找看", "secret"),
			reply("也挺有趣的", "performance"),
		],
	},
	passing: {
		text: "只是路过？那也可以进来看看呀。先选一扇门，我来给你带路。",
		choices: [
			reply("你来带路吧", "tour"),
			reply("看看那扇小门", "door"),
			reply("坐一会儿再走", "stay"),
		],
	},
	stay: {
		text: "就坐在这里吧。不用着急回答。等你想好，我们再接着说。",
		choices: [
			reply("给我张纸条", "note"),
			reply("带我看看日常", "life"),
			reply("重新选个话题", "welcome"),
		],
	},
	secret: {
		text: "嘘，靠近一点看。三扇门，三个小秘密。你想先推开哪一扇？",
		choices: [
			reply("推开休息室", "permit"),
			reply("拿起小纸条", "note"),
			reply("翻过门牌", "door"),
		],
	},
	permit: {
		text: "找到你啦……是说，找到你的摸鱼许可证啦。五分钟，只用来发呆也可以哦。",
		secret: "摸鱼许可证",
		choices: [
			reply("好，休息一下", "rested"),
			reply("还有彩蛋吗", "secret"),
			link("顺便翻翻说说", "/moments/"),
		],
	},
	rested: {
		text: "我已经盖好章了。收进口袋吧，别让站长发现是我偷偷批的。",
		choices: [reply("聊点轻松的", "leisure"), reply("重新出发", "welcome")],
	},
	note: {
		text: "纸条是我折的。上面写着：今天也可以慢慢来。背面？你真的想看吗？",
		secret: "口袋里的小纸条",
		choices: [
			reply("翻到纸条背面", "noteBack"),
			reply("把它收进口袋", "visitor"),
			reply("继续找彩蛋", "secret"),
		],
	},
	noteBack: {
		text: "背面写着：记得吃饭，记得喝水。嗯，都是很重要的秘密，不许笑。",
		choices: [
			link("看看站长日常", "/moments/"),
			reply("我也记一件", "hello"),
			reply("最后一扇门", "door"),
		],
	},
	door: {
		text: "你推开了门……咦，怎么又回到我这里了？嘻，这条路是我特意留的。",
		secret: "绕了一圈的近路",
		choices: [
			reply("这也算彩蛋？", "loop"),
			reply("还有彩蛋吗", "secret"),
			reply("出口在哪儿", "exit"),
		],
	},
	loop: {
		text: "别看我，我可没有动手脚。只是这扇门，好像很喜欢把人送回原地呢。",
		choices: [reply("奖品收下啦", "exit"), reply("再去翻翻纸条", "note")],
	},
	exit: {
		text: "好啦，这次给你真正的路牌。文章、留言板，或者再和米塔说一句？",
		choices: [
			link("去看文章", "/posts/"),
			link("去留言板", "/guestbook/"),
			reply("再陪我聊聊", "welcome"),
		],
	},
};
