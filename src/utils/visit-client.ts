/**
 * 区县级访问流水客户端
 *
 * 采集：页面加载时调 xxapi（复用 visitorLocationConfig）拿访客当前区县地址，
 * 上报到 Cloudflare Worker 的 /api/visit/log，存进 KV。同一会话只查一次
 * xxapi（sessionStorage 缓存），不存原始 IP。
 *
 * 读取：后台看板调 /api/visit/list（站长鉴权），按时间范围 / 区县筛选拉取。
 *
 * 与 umami-client 的分工：umami 走公开分享接口给聚合看板（城市级），
 * 这里是自建的区县级逐次流水，互补。
 */
import { visitorLocationConfig } from "@/config";

/** sessionStorage 键：同一会话只查一次 xxapi，空串也缓存（查过但没拿到） */
const ADDR_SESSION_KEY = "jojostar_visit_address_v1";

/** 不统计的路径前缀（站长后台自己的访问不计入） */
const EXCLUDE_PREFIXES = ["/admin"];

/** 从 xxapi 响应里取地址文本，兼容 {data:{address}} 与 {address} 两种形态 */
function readLocation(payload: unknown): string {
	if (!payload || typeof payload !== "object") return "";
	const root = payload as Record<string, unknown>;
	const node =
		root.data && typeof root.data === "object"
			? (root.data as Record<string, unknown>)
			: root;
	for (const key of ["address", "location", "city"]) {
		const value = node[key] ?? root[key];
		if (typeof value === "string" && value.trim()) {
			return value.replace(/[\s\u3000]+/g, "");
		}
	}
	return "";
}

function cacheAddress(addr: string) {
	try {
		sessionStorage.setItem(ADDR_SESSION_KEY, addr);
	} catch {
		// sessionStorage 不可用（隐私模式等），忽略，下次再查
	}
}

/** 取当前访客的区县地址；sessionStorage 缓存，同一会话只查一次 xxapi */
export async function fetchVisitorAddress(): Promise<string> {
	try {
		const cached = sessionStorage.getItem(ADDR_SESSION_KEY);
		if (cached !== null) return cached;
	} catch {
		// ignore
	}
	const { url, timeoutMs } = visitorLocationConfig;
	try {
		const controller = new AbortController();
		const timer = setTimeout(() => controller.abort(), timeoutMs);
		const res = await fetch(url, {
			signal: controller.signal,
			credentials: "omit",
			referrerPolicy: "no-referrer",
		});
		clearTimeout(timer);
		if (!res.ok) {
			cacheAddress("");
			return "";
		}
		const address = readLocation(await res.json());
		cacheAddress(address);
		return address;
	} catch {
		cacheAddress("");
		return "";
	}
}

/** 轻量 UA 解析：设备 / 浏览器 / 操作系统 */
export function parseUserAgent(ua: string): {
	device: string;
	browser: string;
	os: string;
} {
	const device = /Mobi|Android|iPhone|iPad|iPod/i.test(ua)
		? "mobile"
		: "desktop";
	let browser = "other";
	if (/Edg\//i.test(ua)) browser = "Edge";
	else if (/Chrome\//i.test(ua)) browser = "Chrome";
	else if (/Firefox\//i.test(ua)) browser = "Firefox";
	else if (/Safari\//i.test(ua)) browser = "Safari";
	let os = "other";
	if (/Windows/i.test(ua)) os = "Windows";
	else if (/Mac OS|Macintosh/i.test(ua)) os = "macOS";
	else if (/Android/i.test(ua)) os = "Android";
	else if (/iPhone|iPad|iPod|iOS/i.test(ua)) os = "iOS";
	else if (/Linux/i.test(ua)) os = "Linux";
	return { device, browser, os };
}

/** 上报一次访问（区县 + 时间 + 页面 + 设备）。失败静默，不影响页面 */
export async function reportVisit(path: string, title: string): Promise<void> {
	if (EXCLUDE_PREFIXES.some((p) => path.startsWith(p))) return;
	const { device, browser, os } = parseUserAgent(navigator.userAgent);
	try {
		// 先立即写入访问记录；区县查询在后台完成，不让第三方定位服务拖慢页面。
		const response = await fetch("/api/visit/log", {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ address: "", path, title, device, browser, os }),
			keepalive: true,
		});
		if (!response.ok) return;

		// 不使用 IP/真实身份。拿到区县归属地后更新这条记录，避免重复计数。
		const address = await fetchVisitorAddress();
		if (!address) return;
		await fetch("/api/visit/log", {
			method: "PATCH",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ address, path, title, device, browser, os }),
			keepalive: true,
		});
	} catch {
		// 上报失败静默
	}
}

/** 一条访问记录 */
export interface VisitLog {
	ts: number;
	address: string;
	path: string;
	title: string;
	device: string;
	browser: string;
	os: string;
}

export interface VisitLogsResult {
	count: number;
	data: VisitLog[];
	page: number;
	pageSize: number;
}

/** 站长读取访问流水：时间范围 + 区县筛选 + 分页 */
export async function fetchVisitLogs(params: {
	startAt: number;
	endAt: number;
	page?: number;
	pageSize?: number;
	address?: string;
}): Promise<VisitLogsResult> {
	const qs = new URLSearchParams();
	qs.set("startAt", String(params.startAt));
	qs.set("endAt", String(params.endAt));
	if (params.page) qs.set("page", String(params.page));
	if (params.pageSize) qs.set("pageSize", String(params.pageSize));
	if (params.address) qs.set("address", params.address);
	const res = await fetch(`/api/visit/list?${qs.toString()}`, {
		credentials: "include",
	});
	if (!res.ok) {
		const msg =
			res.status === 501
				? "Worker 还没绑 VISIT_LOG KV"
				: res.status === 401 || res.status === 403
					? "请先用站长账号登录后台"
					: `请求失败 (${res.status})`;
		throw new Error(msg);
	}
	return (await res.json()) as VisitLogsResult;
}

/** 区县聚合统计项 */
export interface VisitStatsItem {
	address: string;
	count: number;
}

/** 站长读取区县聚合排行（看板的区县排行用） */
export async function fetchVisitStats(params: {
	startAt: number;
	endAt: number;
	limit?: number;
}): Promise<VisitStatsItem[]> {
	const qs = new URLSearchParams();
	qs.set("startAt", String(params.startAt));
	qs.set("endAt", String(params.endAt));
	if (params.limit) qs.set("limit", String(params.limit));
	const res = await fetch(`/api/visit/stats?${qs.toString()}`, {
		credentials: "include",
	});
	if (!res.ok) {
		const msg =
			res.status === 501
				? "Worker 还没绑 VISIT_LOG KV"
				: res.status === 401 || res.status === 403
					? "请先用站长账号登录后台"
					: `请求失败 (${res.status})`;
		throw new Error(msg);
	}
	return (await res.json()) as VisitStatsItem[];
}
