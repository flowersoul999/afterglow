/**
 * Umami 统计读数客户端
 *
 * 只走 Umami 的**公开分享接口**（share token），和首页「访问轨迹」取 UV/PV
 * 是同一套链路，不需要站长账号密码，也不新建后端。
 *
 * 读数接口根路径 ≠ 上报脚本地址：Cloud 上挂在 `/analytics/us` 前缀下，
 * 拿脚本地址取 origin 会丢掉前缀导致 404（详见 CLAUDE.md §15 反模式清单）。
 * 所以这里直接复用 siteConfig 推导好的 apiBase，口径与首页完全一致。
 *
 * 支持的维度（metrics type）：title / referrer / country / region / city /
 * device / browser / os。`url` 维度被分享权限禁掉了（返回 400），页面排行
 * 改用 `title`，效果一样（标题里带 " - jojostar" 后缀，展示时剥掉）。
 */
import { siteConfig } from "@/config";
import { createCache } from "@/utils/cache-utils";

interface UmamiConfig {
	apiBase: string;
	shareId: string;
}

function readUmamiConfig(): UmamiConfig | null {
	const u = siteConfig.analytics?.umamiAnalytics;
	const apiBase = (
		u?.apiBase ||
		u?.scriptUrl?.replace(/\/script\.js$/, "") ||
		""
	).replace(/\/+$/, "");
	const shareId = u?.shareId || "";
	if (!apiBase || !shareId) return null;
	return { apiBase, shareId };
}

/** 接口没配（缺 shareId 或缺 apiBase）时的统一错误，组件据此显示「未配置」 */
export class UmamiNotConfiguredError extends Error {
	constructor() {
		super("未配置 Umami 统计");
		this.name = "UmamiNotConfiguredError";
	}
}

interface ShareInfo {
	websiteId: string;
	token: string;
}

/**
 * share token 长效（分享页公开信息，不是密钥），缓存 1 小时。
 * 复用首页同一个 localStorage key，避免两个面板各发一次 share 请求。
 */
const shareCache = createCache<ShareInfo>({
	key: "umami_share_data",
	ttl: 3_600_000,
});

async function fetchShare(): Promise<ShareInfo> {
	const cfg = readUmamiConfig();
	if (!cfg) throw new UmamiNotConfiguredError();
	return shareCache.fetch(async () => {
		const response = await fetch(`${cfg.apiBase}/api/share/${cfg.shareId}`);
		if (!response.ok) throw new Error("获取 Umami 分享信息失败");
		const data = (await response.json()) as {
			websiteId?: string;
			entityId?: string;
			token?: string;
		};
		const websiteId = data.websiteId || data.entityId;
		if (!websiteId) throw new Error("Umami 分享信息缺少 websiteId");
		return { websiteId, token: data.token || cfg.shareId };
	});
}

/** 时间范围：毫秒时间戳，闭区间 */
export interface UmamiRange {
	startAt: number;
	endAt: number;
}

/** 看板顶部可选的时间范围预设 */
export interface RangePreset {
	id: string;
	label: string;
	/** 距今天数，1 = 今天，7 = 最近 7 天 */
	days: number;
}

export const RANGE_PRESETS: RangePreset[] = [
	{ id: "today", label: "今天", days: 1 },
	{ id: "7d", label: "最近 7 天", days: 7 },
	{ id: "30d", label: "最近 30 天", days: 30 },
	{ id: "90d", label: "最近 90 天", days: 90 },
];

export function rangeFromDays(days: number): UmamiRange {
	const end = Date.now();
	const start = end - days * 86_400_000;
	return { startAt: start, endAt: end };
}

export interface UmamiStats {
	pageviews: number;
	visitors: number;
	visits: number;
	bounces: number;
	totaltime: number;
	/** 上一周期同维度的值，用于涨跌对比；接口不返回时为 undefined */
	comparison?: {
		pageviews: number;
		visitors: number;
		visits: number;
		bounces: number;
		totaltime: number;
	};
}

export interface UmamiSeriesPoint {
	x: string;
	y: number;
}

export interface UmamiPageviews {
	pageviews: UmamiSeriesPoint[];
	sessions: UmamiSeriesPoint[];
}

export interface UmamiMetric {
	x: string;
	y: number;
	country?: string;
}

/** metrics 允许的维度，url 被分享权限禁用，页面排行用 title */
export type MetricType =
	| "title"
	| "referrer"
	| "country"
	| "region"
	| "city"
	| "device"
	| "browser"
	| "os";

async function apiGet<T>(
	path: string,
	range: UmamiRange,
	extra: Record<string, string> = {},
): Promise<T> {
	const cfg = readUmamiConfig();
	if (!cfg) throw new UmamiNotConfiguredError();
	const { websiteId, token } = await fetchShare();
	const params = new URLSearchParams({
		startAt: String(range.startAt),
		endAt: String(range.endAt),
		...extra,
	});
	const response = await fetch(
		`${cfg.apiBase}/api/websites/${websiteId}${path}?${params}`,
		{
			headers: {
				"x-umami-share-token": token,
				"x-umami-share-context": "1",
				"Content-Type": "application/json",
			},
		},
	);
	if (!response.ok) {
		throw new Error(`Umami 接口 ${path} 请求失败：${response.status}`);
	}
	return (await response.json()) as T;
}

/** 总览：PV / UV / 访问次数 / 跳出数 / 总停留秒数 */
export function fetchStats(range: UmamiRange): Promise<UmamiStats> {
	return apiGet<UmamiStats>("/stats", range);
}

/** 时间序列：unit = hour / day / month */
export function fetchPageviews(
	range: UmamiRange,
	unit: "hour" | "day" | "month" = "day",
): Promise<UmamiPageviews> {
	return apiGet<UmamiPageviews>("/pageviews", range, { unit });
}

/** 单维度排行：页面 / 地区 / 设备 / 浏览器等 */
export function fetchMetrics(
	range: UmamiRange,
	type: MetricType,
	limit = 10,
): Promise<UmamiMetric[]> {
	return apiGet<UmamiMetric[]>("/metrics", range, {
		type,
		limit: String(limit),
	});
}

/* ============================================================
 * 维度展示格式化：Umami 返回的是英文 / 编码，看板上要给人看
 * ============================================================ */

/** 国家代码 → 国旗 emoji，没有国家代码返回空串 */
export function flagEmoji(country?: string): string {
	if (!country) return "";
	const code = country.toUpperCase();
	if (code.length !== 2) return "";
	return String.fromCodePoint(
		...[...code].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65),
	);
}

/** 设备类型：laptop / mobile / desktop → 中文 */
const DEVICE_LABELS: Record<string, string> = {
	laptop: "笔记本",
	mobile: "手机",
	desktop: "桌面",
	tablet: "平板",
};

export function deviceLabel(raw: string): string {
	return DEVICE_LABELS[raw.toLowerCase()] ?? raw;
}

/** 浏览器：内部 slug → 可读名 */
const BROWSER_LABELS: Record<string, string> = {
	chrome: "Chrome",
	"edge-chromium": "Edge",
	"chromium-webview": "网页内",
	safari: "Safari",
	firefox: "Firefox",
	ios: "iOS 浏览器",
	wechat: "微信",
	qq: "QQ 浏览器",
	opera: "Opera",
	samsung: "三星浏览器",
};

export function browserLabel(raw: string): string {
	const key = raw.toLowerCase();
	return BROWSER_LABELS[key] ?? raw;
}

/** 操作系统：基本可读，只把几个常见的转成中文 */
const OS_LABELS: Record<string, string> = {
	"Android OS": "安卓",
	Android: "安卓",
	"Windows 10": "Windows 10",
	"Windows 11": "Windows 11",
};

export function osLabel(raw: string): string {
	return OS_LABELS[raw] ?? raw;
}

/** 来源：referrer 是域名，直接显示；空值归为「直接访问」 */
export function referrerLabel(raw: string): string {
	if (!raw) return "直接访问";
	return raw.replace(/^www\./, "");
}

/** 页面标题剥掉站点后缀「 - jojostar」 */
const SITE_SUFFIX = /\s*-\s*jojostar\s*$/i;

export function pageLabel(raw: string): string {
	return raw.replace(SITE_SUFFIX, "").trim() || raw;
}

/**
 * 省份：Umami 返回 ISO 3166-2 编码（CN-GD），国内映射成省名，
 * 国外保留编码并标国家。直辖市 / 特别行政区也覆盖到。
 */
const CN_REGIONS: Record<string, string> = {
	"CN-BJ": "北京",
	"CN-TJ": "天津",
	"CN-HE": "河北",
	"CN-SX": "山西",
	"CN-NM": "内蒙古",
	"CN-LN": "辽宁",
	"CN-JL": "吉林",
	"CN-HL": "黑龙江",
	"CN-SH": "上海",
	"CN-JS": "江苏",
	"CN-ZJ": "浙江",
	"CN-AH": "安徽",
	"CN-FJ": "福建",
	"CN-JX": "江西",
	"CN-SD": "山东",
	"CN-HA": "河南",
	"CN-HB": "湖北",
	"CN-HN": "湖南",
	"CN-GD": "广东",
	"CN-GX": "广西",
	"CN-HI": "海南",
	"CN-CQ": "重庆",
	"CN-SC": "四川",
	"CN-GZ": "贵州",
	"CN-YN": "云南",
	"CN-XZ": "西藏",
	"CN-SN": "陕西",
	"CN-GS": "甘肃",
	"CN-QH": "青海",
	"CN-NX": "宁夏",
	"CN-XJ": "新疆",
	"CN-TW": "台湾",
	"CN-HK": "香港",
	"CN-MO": "澳门",
};

export function regionLabel(raw: string, country?: string): string {
	if (country === "CN" && CN_REGIONS[raw]) return CN_REGIONS[raw];
	return raw;
}

/** 城市：Umami 给的是英文名，原样显示；配上国旗更直观 */
export function cityLabel(raw: string): string {
	return raw;
}
