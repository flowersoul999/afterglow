<script lang="ts">
/**
 * 后台 · 访问统计
 *
 * 复用 Umami 公开分享接口的数据做聚合看板，不新建后端、不逐访客埋点。
 * 「哪人」体现为 UV（匿名访客去重数，不记录真实身份）；地区精度到 Umami
 * 自带的城市级；时间、页面、设备、浏览器、来源都走对应 metrics 维度。
 *
 * 数据全部客户端实时拉取，切换时间范围就重拉一轮；share token 有 1 小时
 * 持久缓存（和首页共用），所以不会反复打 share 接口。
 */
import {
	AlertCircle,
	BarChart3,
	Clock,
	Eye,
	Globe,
	Loader2,
	MapPin,
	Monitor,
	RefreshCw,
	TrendingDown,
	TrendingUp,
	Users,
} from "lucide-svelte";
import {
	browserLabel,
	cityLabel,
	deviceLabel,
	fetchMetrics,
	fetchPageviews,
	fetchStats,
	flagEmoji,
	osLabel,
	pageLabel,
	RANGE_PRESETS,
	rangeFromDays,
	referrerLabel,
	regionLabel,
	type UmamiMetric,
	UmamiNotConfiguredError,
	type UmamiPageviews,
	type UmamiSeriesPoint,
	type UmamiStats,
} from "@/utils/umami-client";
import {
	fetchVisitLogs,
	fetchVisitStats,
	type VisitLog,
	type VisitStatsItem,
} from "@/utils/visit-client";

interface Props {
	/** 复用后台顶栏的 toast（目前仅失败时本地展示，不打扰顶栏） */
	onNotify?: (text: string) => void;
}

let { onNotify = () => {} }: Props = $props();

let rangeId = $state<string>("7d");
let loading = $state(false);
let error = $state("");
let notConfigured = $state(false);
let requestSeq = 0;

let stats = $state<UmamiStats | null>(null);
let series = $state<UmamiPageviews | null>(null);
let titleMetrics = $state<UmamiMetric[]>([]);
let regionMetrics = $state<UmamiMetric[]>([]);
let cityMetrics = $state<UmamiMetric[]>([]);
let countryMetrics = $state<UmamiMetric[]>([]);
let deviceMetrics = $state<UmamiMetric[]>([]);
let browserMetrics = $state<UmamiMetric[]>([]);
let osMetrics = $state<UmamiMetric[]>([]);
let referrerMetrics = $state<UmamiMetric[]>([]);

/* ---------- 访问流水（区县级，自建 KV，独立于 Umami） ---------- */
let visitLogs = $state<VisitLog[]>([]);
let visitStats = $state<VisitStatsItem[]>([]);
let visitCount = $state(0);
let visitPage = $state(1);
let visitPageSize = 20;
let visitFilterInput = $state("");
let visitFilter = $state(""); // 实际生效的区县筛选（点「筛选」才提交）
let visitLoading = $state(false);
let visitError = $state("");
let visitNotConfigured = $state(false);
let visitSeq = 0;
let visitReloadKey = $state(0);

const visitTotalPages = $derived(
	Math.max(1, Math.ceil(visitCount / visitPageSize)),
);

/** 地区子维度：省份 / 城市 / 国家 */
type RegionTab = "region" | "city" | "country";
let regionTab = $state<RegionTab>("region");

const days = $derived(RANGE_PRESETS.find((p) => p.id === rangeId)?.days ?? 7);
const unit = $derived<"hour" | "day">(days <= 1 ? "hour" : "day");

const activeRegionMetrics = $derived.by(() => {
	if (regionTab === "city") return cityMetrics;
	if (regionTab === "country") return countryMetrics;
	return regionMetrics;
});

function pct(value: number, total: number): number {
	if (!total) return 0;
	return Math.max(0, Math.min(100, (value / total) * 100));
}

/** 对比上一周期的涨跌幅，返回 { dir, text }；上一周期为 0 时只标方向不标百分比 */
function compareDelta(
	curr: number,
	prev: number,
): {
	dir: "up" | "down" | "flat";
	text: string;
} {
	if (!prev) {
		if (curr > 0) return { dir: "up", text: "新增" };
		return { dir: "flat", text: "—" };
	}
	const delta = ((curr - prev) / prev) * 100;
	if (Math.abs(delta) < 0.5) return { dir: "flat", text: "持平" };
	const dir: "up" | "down" = delta > 0 ? "up" : "down";
	return { dir, text: `${delta > 0 ? "+" : ""}${delta.toFixed(0)}%` };
}

/** 平均停留秒数 → 可读时长 */
function formatDuration(totalSeconds: number, visits: number): string {
	if (!visits) return "0 秒";
	const avg = Math.round(totalSeconds / visits);
	if (avg < 60) return `${avg} 秒`;
	const min = Math.floor(avg / 60);
	const sec = avg % 60;
	return sec ? `${min} 分 ${sec} 秒` : `${min} 分钟`;
}

function bounceRate(bounces: number, visits: number): string {
	if (!visits) return "0%";
	return `${((bounces / visits) * 100).toFixed(1)}%`;
}

function formatNumber(n: number): string {
	return n.toLocaleString("zh-CN");
}

/** 时间序列的 x 轴标签：ISO 日期 → MM-DD 或 HH:00 */
function seriesLabel(iso: string): string {
	const d = new Date(iso);
	if (Number.isNaN(d.getTime())) return iso;
	if (unit === "hour") {
		return `${String(d.getHours()).padStart(2, "0")}:00`;
	}
	return `${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

const maxSeriesY = $derived.by(() => {
	const points = series?.pageviews ?? [];
	return points.reduce((m, p) => Math.max(m, p.y), 0);
});

/** 排行条需要一个总数算百分比；同一维度里取第一条（已按 y 倒序）当基准 */
function barWidth(value: number, top: number): string {
	return `${pct(value, top)}%`;
}

/** 地区维度子 tab（抽到脚本里，避免在模板写内联类型化数组） */
const REGION_TABS: { id: RegionTab; label: string }[] = [
	{ id: "region", label: "省份" },
	{ id: "city", label: "城市" },
	{ id: "country", label: "国家" },
];

/** 趋势图柱子高度百分比（复杂表达式提到脚本，避免模板解析问题） */
function barHeight(point: UmamiSeriesPoint): string {
	if (!maxSeriesY) return "0%";
	return `${(point.y / maxSeriesY) * 100}%`;
}

/** 趋势图柱子 hover 文案 */
function barTitle(point: UmamiSeriesPoint): string {
	const visits = series?.sessions.find((s) => s.x === point.x)?.y ?? 0;
	return `${seriesLabel(point.x)} · PV ${point.y} · 访问 ${visits}`;
}

/** 地区排行项的展示名，按当前子维度（省份/城市/国家）格式化 */
function regionDisplayLabel(item: UmamiMetric): string {
	if (regionTab === "country") return item.x;
	if (regionTab === "city") return cityLabel(item.x);
	return regionLabel(item.x, item.country);
}

async function load(): Promise<void> {
	const seq = ++requestSeq;
	loading = true;
	error = "";
	notConfigured = false;
	const range = rangeFromDays(days);
	try {
		const [s, pv, title, region, city, country, device, browser, os, referrer] =
			await Promise.all([
				fetchStats(range),
				fetchPageviews(range, unit),
				fetchMetrics(range, "title", 10),
				fetchMetrics(range, "region", 10),
				fetchMetrics(range, "city", 10),
				fetchMetrics(range, "country", 10),
				fetchMetrics(range, "device", 10),
				fetchMetrics(range, "browser", 10),
				fetchMetrics(range, "os", 10),
				fetchMetrics(range, "referrer", 10),
			]);
		// 切换范围后旧请求回来直接丢弃，避免覆盖新数据
		if (seq !== requestSeq) return;
		stats = s;
		series = pv;
		titleMetrics = title;
		regionMetrics = region;
		cityMetrics = city;
		countryMetrics = country;
		deviceMetrics = device;
		browserMetrics = browser;
		osMetrics = os;
		referrerMetrics = referrer;
	} catch (e) {
		if (seq !== requestSeq) return;
		if (e instanceof UmamiNotConfiguredError) {
			notConfigured = true;
		} else {
			error = e instanceof Error ? e.message : "加载统计数据失败";
		}
	} finally {
		if (seq === requestSeq) loading = false;
	}
}

// 初次挂载 + 切换时间范围都重拉；显式读 rangeId 让 effect 订阅它
$effect(() => {
	void rangeId;
	void load();
});

/** 切换时间范围：重置流水分页与筛选，两个 effect 会各自重拉 */
function setRange(id: string) {
	if (id === rangeId) return;
	rangeId = id;
	visitPage = 1;
	visitFilterInput = "";
	visitFilter = "";
}

/** 手动刷新流水（重置分页 + 触发 effect） */
function refreshVisits() {
	visitPage = 1;
	visitReloadKey++;
}

/** 流水面板：时间戳 → MM-DD HH:mm */
function visitTime(ts: number): string {
	const d = new Date(ts);
	const MM = String(d.getMonth() + 1).padStart(2, "0");
	const DD = String(d.getDate()).padStart(2, "0");
	const HH = String(d.getHours()).padStart(2, "0");
	const mm = String(d.getMinutes()).padStart(2, "0");
	return `${MM}-${DD} ${HH}:${mm}`;
}

/** 流水面板：设备 · 浏览器 · 操作系统 合并短标签 */
function visitMeta(log: VisitLog): string {
	return `${deviceLabel(log.device)} · ${log.browser} · ${log.os}`;
}

/** 加载访问流水：列表 + 区县聚合，独立于 Umami（Umami 没配也能看） */
async function loadVisits(): Promise<void> {
	const seq = ++visitSeq;
	visitLoading = true;
	visitError = "";
	visitNotConfigured = false;
	const range = rangeFromDays(days);
	try {
		const [list, stats] = await Promise.all([
			fetchVisitLogs({
				startAt: range.startAt,
				endAt: range.endAt,
				page: visitPage,
				pageSize: visitPageSize,
				address: visitFilter || undefined,
			}),
			fetchVisitStats({
				startAt: range.startAt,
				endAt: range.endAt,
				limit: 20,
			}),
		]);
		if (seq !== visitSeq) return;
		visitLogs = list.data;
		visitCount = list.count;
		visitStats = stats;
	} catch (e) {
		if (seq !== visitSeq) return;
		const msg = e instanceof Error ? e.message : "加载访问流水失败";
		if (msg.includes("没绑 VISIT_LOG") || msg.includes("501")) {
			visitNotConfigured = true;
		} else {
			visitError = msg;
		}
	} finally {
		if (seq === visitSeq) visitLoading = false;
	}
}

/** 提交区县筛选：重置分页，effect 重拉 */
function applyVisitFilter() {
	visitFilter = visitFilterInput.trim();
	visitPage = 1;
}

/** 筛选输入框回车即提交（提到脚本，避免模板内写复杂表达式） */
function onFilterKeydown(e: KeyboardEvent) {
	if (e.key === "Enter") applyVisitFilter();
}

/** 点区县排行 chip：填入筛选并重置分页 */
function pickVisitStat(addr: string) {
	visitFilterInput = addr;
	visitFilter = addr;
	visitPage = 1;
}

// 访问流水：初次挂载 + 切范围 / 翻页 / 改筛选 / 手动刷新 都重拉
$effect(() => {
	void rangeId;
	void visitPage;
	void visitFilter;
	void visitReloadKey;
	void loadVisits();
});

const overviewCards = $derived.by(() => {
	if (!stats) return [];
	return [
		{
			label: "访客",
			hint: "匿名去重，不记录身份",
			value: formatNumber(stats.visitors),
			icon: Users,
			delta: compareDelta(stats.visitors, stats.comparison?.visitors ?? 0),
		},
		{
			label: "访问量",
			hint: "页面浏览次数 PV",
			value: formatNumber(stats.pageviews),
			icon: Eye,
			delta: compareDelta(stats.pageviews, stats.comparison?.pageviews ?? 0),
		},
		{
			label: "访问次数",
			hint: "会话数",
			value: formatNumber(stats.visits),
			icon: BarChart3,
			delta: compareDelta(stats.visits, stats.comparison?.visits ?? 0),
		},
		{
			label: "跳出率",
			hint: "只看一页就走",
			value: bounceRate(stats.bounces, stats.visits),
			icon: TrendingDown,
			delta: null,
		},
		{
			label: "平均停留",
			hint: "每次访问",
			value: formatDuration(stats.totaltime, stats.visits),
			icon: Clock,
			delta: null,
		},
		{
			label: "覆盖地区",
			hint: "有访问的城市数",
			value: formatNumber(cityMetrics.length),
			icon: MapPin,
			delta: null,
		},
	];
});
</script>

<section class="admin-analytics">
	<header class="admin-analytics__head">
		<div class="admin-analytics__title-row">
			<h2 class="admin-analytics__title">访问统计</h2>
			<span class="admin-analytics__subtitle">数据来自 Umami · 实时读取</span>
		</div>
		<div class="admin-analytics__actions">
			<div class="admin-analytics__range" role="tablist" aria-label="时间范围">
				{#each RANGE_PRESETS as preset (preset.id)}
					<button
						type="button"
						role="tab"
						class="admin-analytics__range-btn"
						class:is-active={preset.id === rangeId}
						aria-selected={preset.id === rangeId}
						onclick={() => setRange(preset.id)}
					>
						{preset.label}
					</button>
				{/each}
			</div>
			<button
				type="button"
				class="admin-icon-btn"
				title="刷新数据"
				aria-label="刷新数据"
				onclick={() => {
					void load();
					refreshVisits();
				}}
				disabled={loading || visitLoading}
			>
				<RefreshCw size={13} class={loading ? "spin" : ""} />
			</button>
		</div>
	</header>

	<div class="admin-analytics__scroll">
		{#if notConfigured}
			<div class="admin-analytics__empty">
				<AlertCircle size={28} />
				<p>未配置 Umami 统计</p>
				<span>
					在 <code>.env</code> 里填入 <code>PUBLIC_UMAMI_WEBSITE_ID</code> 与
					<code>PUBLIC_UMAMI_SHARE_ID</code> 后即可读取
				</span>
			</div>
		{:else if error && !stats}
			<div class="admin-analytics__empty">
				<AlertCircle size={28} />
				<p>{error}</p>
				<button type="button" class="admin-btn" onclick={() => load()}>重试</button>
			</div>
		{:else}
			{#if error}
				<div class="admin-analytics__error">
					<AlertCircle size={14} />
					<span>{error}</span>
					<button type="button" class="admin-analytics__retry" onclick={() => load()}>重试</button>
				</div>
			{/if}

			<!-- 总览卡片 -->
			<div class="admin-analytics__overview">
				{#each overviewCards as card (card.label)}
					<div class="aa-card aa-card--metric">
						<div class="aa-card__metric-head">
							<span class="aa-card__metric-icon">
								<svelte:component this={card.icon} size={14} />
							</span>
							<span class="aa-card__metric-label">{card.label}</span>
						</div>
						<p class="aa-card__metric-value">
							{#if loading && !stats}
								<span class="aa-card__skeleton">--</span>
							{:else}
								{card.value}
							{/if}
						</p>
						<div class="aa-card__metric-foot">
							<span class="aa-card__metric-hint">{card.hint}</span>
							{#if card.delta}
								<span
									class="aa-card__delta"
									class:is-up={card.delta.dir === "up"}
									class:is-down={card.delta.dir === "down"}
								>
									{#if card.delta.dir === "up"}
										<TrendingUp size={11} />
									{:else if card.delta.dir === "down"}
										<TrendingDown size={11} />
									{/if}
									{card.delta.text}
								</span>
							{/if}
						</div>
					</div>
				{/each}
			</div>

			<!-- 趋势图 -->
			<div class="aa-card aa-card--chart">
				<div class="aa-card__head">
					<h3>访问趋势</h3>
					<span class="aa-card__head-sub">
						{unit === "hour" ? "按小时" : "按天"} · PV
					</span>
				</div>
				<div class="aa-chart">
					{#if loading && !series}
						<div class="aa-chart__placeholder"><Loader2 size={18} class="spin" /> 加载中…</div>
					{:else if !series || series.pageviews.length === 0}
						<div class="aa-chart__placeholder">这段时间没有访问数据</div>
					{:else}
						<div class="aa-chart__bars">
							{#each series.pageviews as point (point.x)}
								<div class="aa-chart__bar-wrap">
									<div
										class="aa-chart__bar"
										style:height={barHeight(point)}
										title={barTitle(point)}
									>
										<span class="aa-chart__bar-val">{point.y || ""}</span>
									</div>
									<span class="aa-chart__bar-label">{seriesLabel(point.x)}</span>
								</div>
							{/each}
						</div>
					{/if}
				</div>
			</div>

			<!-- 排行区：两列网格 -->
			<div class="admin-analytics__grid">
				<!-- 热门页面 -->
				<div class="aa-card">
					<div class="aa-card__head">
						<h3>热门页面</h3>
						<span class="aa-card__head-sub">TOP {titleMetrics.length}</span>
					</div>
					<ol class="aa-rank">
						{#each titleMetrics as item, i (item.x)}
							<li class="aa-rank__row">
								<span class="aa-rank__idx">{i + 1}</span>
								<div class="aa-rank__main">
									<div class="aa-rank__label-row">
										<span class="aa-rank__label" title={item.x}>{pageLabel(item.x)}</span>
										<span class="aa-rank__value">{formatNumber(item.y)}</span>
									</div>
									<div class="aa-rank__bar">
										<i style:width={barWidth(item.y, titleMetrics[0]?.y ?? 1)} />
									</div>
								</div>
							</li>
						{:else}
							<li class="aa-rank__empty">暂无数据</li>
						{/each}
					</ol>
				</div>

				<!-- 地区分布 -->
				<div class="aa-card">
					<div class="aa-card__head">
						<h3>地区分布</h3>
						<div class="aa-card__tabs" role="tablist">
							{#each REGION_TABS as tab (tab.id)}
								<button
									type="button"
									class="aa-card__tab"
									class:is-active={regionTab === tab.id}
									onclick={() => (regionTab = tab.id)}
								>
									{tab.label}
								</button>
							{/each}
						</div>
					</div>
					<ol class="aa-rank">
						{#each activeRegionMetrics as item, i (item.x)}
							<li class="aa-rank__row">
								<span class="aa-rank__idx">{i + 1}</span>
								<div class="aa-rank__main">
									<div class="aa-rank__label-row">
										<span class="aa-rank__label">
											{#if item.country}
												<span class="aa-rank__flag">{flagEmoji(item.country)}</span>
											{/if}
											{regionDisplayLabel(item)}
										</span>
										<span class="aa-rank__value">{formatNumber(item.y)}</span>
									</div>
									<div class="aa-rank__bar">
										<i style:width={barWidth(item.y, activeRegionMetrics[0]?.y ?? 1)} />
									</div>
								</div>
							</li>
						{:else}
							<li class="aa-rank__empty">暂无数据</li>
						{/each}
					</ol>
				</div>

				<!-- 设备 -->
				<div class="aa-card">
					<div class="aa-card__head">
						<h3>设备</h3>
					</div>
					<ol class="aa-rank">
						{#each deviceMetrics as item, i (item.x)}
							<li class="aa-rank__row">
								<span class="aa-rank__idx">{i + 1}</span>
								<div class="aa-rank__main">
									<div class="aa-rank__label-row">
										<span class="aa-rank__label">
											<Monitor size={12} class="aa-rank__inline-icon" />
											{deviceLabel(item.x)}
										</span>
										<span class="aa-rank__value">{formatNumber(item.y)}</span>
									</div>
									<div class="aa-rank__bar">
										<i style:width={barWidth(item.y, deviceMetrics[0]?.y ?? 1)} />
									</div>
								</div>
							</li>
						{:else}
							<li class="aa-rank__empty">暂无数据</li>
						{/each}
					</ol>
				</div>

				<!-- 浏览器 -->
				<div class="aa-card">
					<div class="aa-card__head">
						<h3>浏览器</h3>
					</div>
					<ol class="aa-rank">
						{#each browserMetrics as item, i (item.x)}
							<li class="aa-rank__row">
								<span class="aa-rank__idx">{i + 1}</span>
								<div class="aa-rank__main">
									<div class="aa-rank__label-row">
										<span class="aa-rank__label">{browserLabel(item.x)}</span>
										<span class="aa-rank__value">{formatNumber(item.y)}</span>
									</div>
									<div class="aa-rank__bar">
										<i style:width={barWidth(item.y, browserMetrics[0]?.y ?? 1)} />
									</div>
								</div>
							</li>
						{:else}
							<li class="aa-rank__empty">暂无数据</li>
						{/each}
					</ol>
				</div>

				<!-- 操作系统 -->
				<div class="aa-card">
					<div class="aa-card__head">
						<h3>操作系统</h3>
					</div>
					<ol class="aa-rank">
						{#each osMetrics as item, i (item.x)}
							<li class="aa-rank__row">
								<span class="aa-rank__idx">{i + 1}</span>
								<div class="aa-rank__main">
									<div class="aa-rank__label-row">
										<span class="aa-rank__label">{osLabel(item.x)}</span>
										<span class="aa-rank__value">{formatNumber(item.y)}</span>
									</div>
									<div class="aa-rank__bar">
										<i style:width={barWidth(item.y, osMetrics[0]?.y ?? 1)} />
									</div>
								</div>
							</li>
						{:else}
							<li class="aa-rank__empty">暂无数据</li>
						{/each}
					</ol>
				</div>

				<!-- 来源 -->
				<div class="aa-card">
					<div class="aa-card__head">
						<h3>来源 / 引荐</h3>
						<Globe size={12} class="aa-card__head-icon" />
					</div>
					<ol class="aa-rank">
						{#each referrerMetrics as item, i (item.x)}
							<li class="aa-rank__row">
								<span class="aa-rank__idx">{i + 1}</span>
								<div class="aa-rank__main">
									<div class="aa-rank__label-row">
										<span class="aa-rank__label">{referrerLabel(item.x)}</span>
										<span class="aa-rank__value">{formatNumber(item.y)}</span>
									</div>
									<div class="aa-rank__bar">
										<i style:width={barWidth(item.y, referrerMetrics[0]?.y ?? 1)} />
									</div>
								</div>
							</li>
						{:else}
							<li class="aa-rank__empty">暂无数据</li>
						{/each}
					</ol>
				</div>
			</div>

			<p class="admin-analytics__footnote">
				仅记录匿名访问时间、页面与设备，不记录真实身份或原始 IP；区县来自第三方 IP 归属地查询，可能有误差，不代表 GPS 实际位置。
			</p>
		{/if}

		<!-- 访问流水：区县级，自建 KV 采集，独立于 Umami（Umami 没配也能看） -->
		<div class="aa-card admin-analytics__visits">
			<div class="aa-card__head">
				<h3>访问流水</h3>
				<span class="aa-card__head-sub">区县级 · 自建采集 · 共 {visitCount} 条</span>
			</div>

			<div class="aa-visits__toolbar">
				<input
					type="text"
					class="aa-visits__filter"
					placeholder="筛选区县（如：襄阳、谷城）"
					bind:value={visitFilterInput}
					onkeydown={onFilterKeydown}
				/>
				<button type="button" class="admin-icon-btn" onclick={applyVisitFilter}>筛选</button>
				<button type="button" class="admin-icon-btn" onclick={refreshVisits}>刷新</button>
				{#if visitFilter}
					<button type="button" class="admin-icon-btn" onclick={() => pickVisitStat("")}>清除</button>
				{/if}
			</div>

			{#if visitNotConfigured}
				<div class="aa-visits__empty">
					<MapPin size={18} />
					<p>
						还没启用区县级流水：需在 Cloudflare Worker 绑定 KV namespace（变量名
						VISIT_LOG），并在 Triggers → Routes 加一条 jojocode.cn/api/visit/*，然后重新部署 Worker。
					</p>
				</div>
			{:else if visitLoading && visitLogs.length === 0}
				<div class="aa-visits__empty">加载访问流水…</div>
			{:else if visitError}
				<div class="aa-visits__empty">
					<span>{visitError}</span>
					<button type="button" class="admin-icon-btn" onclick={refreshVisits}>重试</button>
				</div>
			{:else}
				{#if visitStats.length}
					<div class="aa-visits__stats">
						{#each visitStats as s (s.address)}
							<button
								type="button"
								class="aa-visits__chip"
								class:is-active={visitFilter === s.address}
								onclick={() => pickVisitStat(s.address)}
								title={s.address || "未知地区"}
							>
								<span class="aa-visits__chip-addr">{s.address || "未知"}</span>
								<span class="aa-visits__chip-count">{s.count}</span>
							</button>
						{/each}
					</div>
				{/if}

				<ol class="aa-visits__list">
					{#each visitLogs as log (log.ts + log.path)}
						<li class="aa-visits__row">
							<span class="aa-visits__time">{visitTime(log.ts)}</span>
							<span class="aa-visits__addr" title={log.address}>{log.address || "未知地区"}</span>
							<span class="aa-visits__page" title={log.path}>{log.title || log.path}</span>
							<span class="aa-visits__meta">{visitMeta(log)}</span>
						</li>
					{:else}
						<li class="aa-visits__empty">这段时间没有访问记录</li>
					{/each}
				</ol>

				<div class="aa-visits__pager">
					<button
						type="button"
						class="admin-icon-btn"
						disabled={visitPage <= 1}
						onclick={() => (visitPage -= 1)}
					>
						上一页
					</button>
					<span>第 {visitPage} / {visitTotalPages} 页 · 共 {visitCount} 条</span>
					<button
						type="button"
						class="admin-icon-btn"
						disabled={visitPage >= visitTotalPages}
						onclick={() => (visitPage += 1)}
					>
						下一页
					</button>
				</div>
			{/if}
		</div>
	</div>
</section>
