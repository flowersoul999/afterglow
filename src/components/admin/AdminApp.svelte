<script lang="ts">
/**
 * 站内后台（/admin）
 *
 * 像素小屋 → 内容列表 / 编辑器。所有数据都走 Cloudflare Worker 代理的 GitHub
 * Contents API，没有第二套存储 —— 「存入草稿箱」只把内容攒进本地队列，
 * 「提交全部」才合成一次 commit，所以「提交 ≠ 上线」这条得一直摆在界面上。
 *
 * 边界：删除仍然立即提交（见 handleDelete），不进队列 —— 一次删多篇的需求
 * 还没出现，先保持「点了就删」的直觉，别和草稿箱的语义混在一起。
 *
 * 这个组件只在 /admin 路由里挂载，不在 Swup 容器内，所以进页面时自己
 * bootstrap 一次登录态（正常页面是 EditorRoot 干的活）。
 */
import {
	ExternalLink,
	Files,
	Github,
	Loader2,
	LockKeyhole,
	Menu,
	Moon,
	RefreshCw,
	Search,
	Sun,
} from "lucide-svelte";
import { onMount } from "svelte";
import AdminAnalyticsBoard from "@/components/admin/AdminAnalyticsBoard.svelte";
import AdminBatchQueue from "@/components/admin/AdminBatchQueue.svelte";
import AdminEditor from "@/components/admin/AdminEditor.svelte";
import AdminList from "@/components/admin/AdminList.svelte";
import AdminStatusBoard from "@/components/admin/AdminStatusBoard.svelte";
import { adminCollections, findCollection } from "@/config/admin-collections";
import {
	BATCH_QUEUE_STORAGE_KEY,
	createQueuedDraftId,
	parseQueuedDrafts,
	type QueuedDraft,
	upsertQueuedDraft,
} from "@/utils/editor/batch-queue";
import {
	type AdminEntry,
	buildPath,
	invalidateEntries,
	listEntries,
	loadEntry,
	removeEntry,
} from "@/utils/editor/content-repo";
import {
	type ContentDoc,
	createDocument,
	nowStamp,
	parseContent,
	readField,
	serializeContent,
	writeField,
} from "@/utils/editor/content-serializer";
import { editor } from "@/utils/editor/editor-store";
import { EditorApiError, writeBatch } from "@/utils/editor/github-client";
import "@/styles/pages/admin.css";
import "@/styles/pages/admin-cabin.css";
import Key from "@/i18n/i18nKey";
import { i18n } from "@/i18n/translation";

let collectionId = $state(adminCollections[0].id);
const collection = $derived(findCollection(collectionId));
/** 私有集合（「状态」时间轴、「访问统计」看板）走自己的面板，不读 src/content */
const isPrivateBoard = $derived(collection.privateBoard === true);

let entries = $state<AdminEntry[]>([]);
let listLoading = $state(false);
let listError = $state("");
let query = $state("");

let selectedPath = $state("");
let isNew = $state(false);
let doc = $state<ContentDoc | null>(null);
let sha = $state("");
let docLoading = $state(false);
let docError = $state("");
let saving = $state(false);
let queuedDrafts = $state<QueuedDraft[]>([]);
let editingQueueId = $state("");
let queueOpen = $state(false);
let home = $state(true);
let menu = $state(false);
let hour = $state(12);
let pet = $state(0);
let search = $state<HTMLInputElement>();
let recent = $state<string[]>([]);
const recentKey = "jojo-cabin-recent";
function remember(paths: string[]): void {
	recent = paths.slice(0, 8);
	try {
		localStorage.setItem(recentKey, JSON.stringify(recent));
	} catch {
		/* 仅保留本次访问 */
	}
}
function quickCreate(id: string): void {
	switchCollection(id, id === "posts");
	startCreate();
}
let batchSubmitting = $state(false);
let batchError = $state("");
let listRequestSeq = 0;
let entryRequestSeq = 0;
/** 新建时的分类（目录名），保存时决定文件落在哪 */
let draftCategory = $state("");

let toast = $state("");
let toastTimer: ReturnType<typeof setTimeout> | null = null;
let confettiOn = $state(false);
let confettiKey = $state(0);
let confettiTimer: ReturnType<typeof setTimeout> | null = null;
/** 羊皮纸 / 夜色，选择存 localStorage，默认白天 */
const ADMIN_THEME_KEY = "admin-theme";
type AdminTheme = "day" | "night";
let adminTheme = $state<AdminTheme>("day");

function handleEscape(event: KeyboardEvent): void {
	if (houseOpen) return;
	if (
		(event.ctrlKey || event.metaKey) &&
		event.key.toLowerCase() === "k" &&
		search &&
		!doc &&
		!queueOpen
	) {
		event.preventDefault();
		search.focus();
		return;
	}
	if (event.key !== "Escape") return;
	if (queueOpen) return;
	if (docLoading || doc || docError) closeEditor();
	else menu = false;
}

function toggleTheme(): void {
	adminTheme = adminTheme === "day" ? "night" : "day";
	try {
		localStorage.setItem(ADMIN_THEME_KEY, adminTheme);
	} catch {
		// 隐私模式下 localStorage 不可写，本次切换仍然生效
	}
}

/** 撒花纸片：径向散开、四种主题色轮换，纯 CSS 动画不引第三方库 */
const CONFETTI = Array.from({ length: 14 }, (_, index) => {
	const angle = (index / 14) * Math.PI * 2;
	const distance = 68 + (index % 3) * 24;
	const palette = [
		"oklch(0.82 0.145 88)",
		"oklch(0.68 0.2 300)",
		"oklch(0.75 0.13 210)",
		"oklch(0.78 0.15 5)",
	];
	return {
		color: palette[index % palette.length],
		delay: `${(index % 4) * 35}ms`,
		x: `${(Math.cos(angle) * distance).toFixed(0)}px`,
		y: `${(Math.sin(angle) * distance - 26).toFixed(0)}px`,
		rotate: `${(index % 2 ? -1 : 1) * (180 + index * 27)}deg`,
	};
});
/** 首次确认登录后自动拉一次列表，之后靠手动刷新 / 保存后失效缓存 */
let listBooted = false;

const authed = $derived($editor.isEditor);
const checking = $derived($editor.status === "checking");

const filtered = $derived.by(() => {
	const keyword = query.trim().toLowerCase();
	if (!keyword) return entries;
	return entries.filter(
		(entry) =>
			entry.display.toLowerCase().includes(keyword) ||
			entry.category.toLowerCase().includes(keyword),
	);
});

function notify(text: string): void {
	toast = text;
	confettiKey += 1;
	confettiOn = true;
	if (confettiTimer) clearTimeout(confettiTimer);
	confettiTimer = setTimeout(() => {
		confettiOn = false;
	}, 1150);
	if (toastTimer) clearTimeout(toastTimer);
	toastTimer = setTimeout(() => {
		toast = "";
	}, 3200);
}

function persistQueue(next: QueuedDraft[]): void {
	queuedDrafts = next;
	try {
		if (next.length === 0) {
			localStorage.removeItem(BATCH_QUEUE_STORAGE_KEY);
			return;
		}
		localStorage.setItem(BATCH_QUEUE_STORAGE_KEY, JSON.stringify(next));
	} catch {
		// 隐私模式 / 配额满：内存里的队列还能用，只是刷新后会丢
	}
}

/**
 * 统一收口接口错误。
 *
 * 401 单独处理：它代表 Cookie 里的 GitHub token 已经失效，而不是「这条请求
 * 恰好失败」。只把文案塞进列表错误框的话，界面会一直停在「已登录」的外壳里，
 * 点「重试」永远拿到同一个 401 —— 必须把登录态整体作废、切回登录门，
 * 用户才有「重新登录」这条出路（2026-11-26 站长报障）。
 */
async function handleApiError(
	error: unknown,
	apply: (message: string) => void,
): Promise<void> {
	if (error instanceof EditorApiError && error.status === 401) {
		await editor.expireSession();
		return;
	}
	apply(editor.describeError(error));
}

async function refreshList(force = false): Promise<void> {
	if (!$editor.isEditor) return;
	// 「状态」的数据在私有仓库里，列表由 AdminStatusBoard 自己拉 ——
	// 走这条公开仓库的列目录通道只会拿到 403。
	if (collection.privateBoard) return;
	const requestSeq = ++listRequestSeq;
	const targetCollection = collection;
	listLoading = true;
	listError = "";
	try {
		const result = await listEntries(targetCollection, editor.branch, {
			force,
		});
		if (requestSeq === listRequestSeq) entries = result;
	} catch (error) {
		if (requestSeq === listRequestSeq) {
			await handleApiError(error, (message) => {
				listError = message;
			});
		}
	} finally {
		if (requestSeq === listRequestSeq) listLoading = false;
	}
}

async function openEntry(path: string): Promise<void> {
	if (path === selectedPath && !isNew) return;
	const requestSeq = ++entryRequestSeq;
	selectedPath = path;
	isNew = false;
	// 从列表打开的条目和队列里的草稿不是同一条，别让旧 id 影响入队替换
	editingQueueId = "";
	docLoading = true;
	docError = "";
	doc = null;
	try {
		const loaded = await loadEntry(path, editor.branch);
		if (requestSeq !== entryRequestSeq) return;
		if (!loaded) {
			docError = "文件读不到了，可能刚被删掉或改名";
			return;
		}
		doc = loaded.doc;
		if (collection.id === "posts")
			remember([path, ...recent.filter((item) => item !== path)]);
		sha = loaded.sha;
	} catch (error) {
		if (requestSeq === entryRequestSeq) {
			await handleApiError(error, (message) => {
				docError = message;
			});
		}
	} finally {
		if (requestSeq === entryRequestSeq) docLoading = false;
	}
}

function startCreate(): void {
	entryRequestSeq += 1;
	isNew = true;
	selectedPath = "";
	sha = "";
	docError = "";
	editingQueueId = "";
	draftCategory = collection.defaultCategory ?? "";

	const draft = createDocument();
	const stamp = nowStamp(!collection.dateOnly);

	// 所有字段都先建好 entry，顺序就是配置表里的顺序；
	// 空值在序列化时会被跳过，所以不会凭空多出 `description: ""`
	for (const field of collection.fields) {
		if (field.key === collection.dateField) {
			writeField(draft, field.key, stamp);
			continue;
		}
		if (field.type === "switch") {
			writeField(draft, field.key, Boolean(field.initial));
			continue;
		}
		if (field.type === "tags") {
			writeField(draft, field.key, []);
			continue;
		}
		writeField(
			draft,
			field.key,
			field.initial !== undefined ? String(field.initial) : "",
		);
	}

	doc = draft;
}

function closeEditor(): void {
	entryRequestSeq += 1;
	selectedPath = "";
	docLoading = false;
	isNew = false;
	doc = null;
	sha = "";
	docError = "";
	editingQueueId = "";
}

function currentDraftMeta(): {
	title: string;
	stamp: string;
	path: string;
} | null {
	if (!doc) return null;
	const titleValue = readField(doc, collection.titleField ?? "title");
	const title =
		(typeof titleValue === "string" && titleValue.trim()) || "未命名";
	const dateValue =
		collection.dateField && readField(doc, collection.dateField);
	const stamp =
		typeof dateValue === "string" && dateValue
			? dateValue
			: nowStamp(!collection.dateOnly);
	return {
		title,
		stamp,
		path: buildPath(collection, {
			title,
			date: stamp,
			category: draftCategory,
		}),
	};
}

/**
 * 把当前编辑中的内容存进草稿箱。
 *
 * 纯本地动作：不发请求、不刷新列表。「存草稿」的频率很高，每次都打一轮
 * GitHub 既慢又容易撞冲突，真正的写入统一留给「提交全部」。
 */
function enqueueCurrentDraft(mode: "create" | "update"): void {
	if (!doc) return;
	docError = "";
	const meta = currentDraftMeta();
	if (!meta) return;
	if (collection.id === "daohang") {
		const name = readField(doc, "name");
		const url = readField(doc, "url");
		if (typeof name !== "string" || !name.trim()) {
			docError = "请填写网站名称";
			return;
		}
		if (
			typeof url !== "string" ||
			!URL.canParse(url) ||
			!/^https?:\/\//i.test(url)
		) {
			docError = "请填写以 https:// 或 http:// 开头的完整网址";
			return;
		}
		if (
			mode === "create" &&
			(!draftCategory.trim() ||
				/[\\/]|\.\./.test(draftCategory) ||
				draftCategory === ".")
		) {
			docError = "请填写单个分类文件夹名";
			return;
		}
	}

	const path = mode === "update" ? selectedPath : meta.path;
	if (!path) return;

	try {
		const next = upsertQueuedDraft(queuedDrafts, {
			id: editingQueueId || createQueuedDraftId(),
			collectionId: collection.id,
			collectionLabel: collection.label,
			title: meta.title,
			category: draftCategory,
			path,
			text: serializeContent(doc),
			mode,
		});
		persistQueue(next);
		notify(`已存入草稿箱，共 ${next.length} 条，去右上角「待提交」一键提交`);
		// 新建存完继续开一张空白草稿；更新留在原文上，方便接着改
		if (mode === "create") startCreate();
	} catch (error) {
		docError = error instanceof Error ? error.message : "存入草稿箱失败";
	}
}

/** 编辑已有条目：覆盖同样路径，不能再走「新建撞名加后缀」那条路 */
function handleSave(): void {
	if (saving) return;
	enqueueCurrentDraft("update");
}

/** 新建条目：路径由标题和日期算出来 */
function handleQueue(): void {
	if (!isNew || saving) return;
	enqueueCurrentDraft("create");
}

function editQueuedDraft(item: QueuedDraft): void {
	home = false;
	const target = findCollection(item.collectionId);
	if (collectionId !== target.id) {
		listRequestSeq += 1;
		collectionId = target.id;
		query = "";
		entries = [];
		void refreshList();
	}
	entryRequestSeq += 1;
	// 更新类草稿要回到「编辑已有条目」的形态：路径固定成草稿里的 path，
	// 再存一次才不会被当成新建而换到另一个文件名
	isNew = item.mode === "create";
	selectedPath = isNew ? "" : item.path;
	sha = "";
	docError = "";
	draftCategory = item.category;
	editingQueueId = item.id;
	doc = parseContent(item.text);
	queueOpen = false;
}

function removeQueuedDraft(id: string): void {
	persistQueue(queuedDrafts.filter((item) => item.id !== id));
	if (editingQueueId === id) editingQueueId = "";
}

function clearQueuedDrafts(): void {
	persistQueue([]);
	editingQueueId = "";
	batchError = "";
}

async function submitQueuedDrafts(): Promise<void> {
	if (queuedDrafts.length === 0 || batchSubmitting) return;
	batchSubmitting = true;
	batchError = "";
	const total = queuedDrafts.length;
	const created = queuedDrafts.filter((item) => item.mode === "create").length;
	const updated = total - created;
	// 提交信息按真实内容生成：一眼能看出这批是新建多还是改得多
	const detail = [
		created > 0 ? `新建 ${created}` : "",
		updated > 0 ? `更新 ${updated}` : "",
	]
		.filter(Boolean)
		.join(" / ");
	try {
		await writeBatch({
			branch: editor.branch,
			message: `chore(content): 批量提交 ${total} 条内容（${detail}）`,
			items: queuedDrafts.map((item) => ({
				path: item.path,
				text: item.text,
				collectionId: item.collectionId,
				label: item.title,
				mode: item.mode,
			})),
		});
		for (const collectionId of new Set(
			queuedDrafts.map((item) => item.collectionId),
		)) {
			invalidateEntries(collectionId);
		}
		clearQueuedDrafts();
		queueOpen = false;
		closeEditor();
		await refreshList(true);
		notify(`已提交 ${total} 条，正在重新构建，1~3 分钟后生效`);
	} catch (error) {
		// 失败时保留队列：内容是站长攒了很久才攒出来的，不能因为一次网络错误清空
		await handleApiError(error, (message) => {
			batchError = message;
		});
	} finally {
		batchSubmitting = false;
	}
}

async function handleDelete(): Promise<void> {
	if (!doc || !selectedPath || saving) return;
	saving = true;
	docError = "";
	try {
		await removeEntry({
			collection,
			path: selectedPath,
			sha,
			branch: editor.branch,
			label: selectedPath.split("/").pop() ?? selectedPath,
		});
		remember(recent.filter((item) => item !== selectedPath));
		notify("已提交删除，1~3 分钟后生效");
		closeEditor();
		await refreshList(true);
	} catch (error) {
		await handleApiError(error, (message) => {
			docError = message;
		});
	} finally {
		saving = false;
	}
}

let houseOpen = $state(false);
function previewFailed(): void {
	houseOpen = false;
	notify(i18n(Key.cabinHouseError));
}

$effect(() => {
	if (!authed) {
		houseOpen = false;
		return;
	}
	if (!houseOpen) return;
	let active = true;
	let stop: (() => void) | undefined;
	void import("@/utils/homecoming")
		.then(({ previewHouse }) => {
			if (active)
				stop = previewHouse(() => {
					houseOpen = false;
				}, previewFailed);
		})
		.catch(() => {
			if (active) previewFailed();
		});
	return () => {
		active = false;
		stop?.();
	};
});

function switchCollection(id: string, dashboard = false): void {
	menu = false;
	home = dashboard;
	query = "";
	if (id === collectionId) return;
	listRequestSeq += 1;
	collectionId = id;
	query = "";
	closeEditor();
	entries = [];
	void refreshList();
}

onMount(() => {
	hour = new Date().getHours();
	const clock = setInterval(() => {
		hour = new Date().getHours();
	}, 60000);
	try {
		const paths: unknown = JSON.parse(localStorage.getItem(recentKey) || "[]");
		if (Array.isArray(paths))
			recent = paths.filter((item) => typeof item === "string").slice(0, 8);
	} catch {
		/* 忽略损坏的记录 */
	}
	try {
		const saved = localStorage.getItem(ADMIN_THEME_KEY);
		if (saved === "day" || saved === "night") adminTheme = saved;
	} catch {
		// 读不到就用默认白天
	}

	// 队列早期存在 sessionStorage；搬进 localStorage 后清掉旧键，避免关页即丢
	let raw: string | null = null;
	try {
		raw = localStorage.getItem(BATCH_QUEUE_STORAGE_KEY);
		if (!raw) {
			const legacy = sessionStorage.getItem(BATCH_QUEUE_STORAGE_KEY);
			if (legacy) {
				raw = legacy;
				localStorage.setItem(BATCH_QUEUE_STORAGE_KEY, legacy);
			}
		}
		sessionStorage.removeItem(BATCH_QUEUE_STORAGE_KEY);
	} catch {
		// 存储不可用时队列只活在内存里
	}
	queuedDrafts = parseQueuedDrafts(raw);

	void editor.bootstrap();
	return () => {
		clearInterval(clock);
		if (toastTimer) clearTimeout(toastTimer);
		if (confettiTimer) clearTimeout(confettiTimer);
	};
});

// bootstrap 是异步的，等登录态落定再拉列表；$effect 比轮询干净
$effect(() => {
	if (!authed || listBooted) return;
	listBooted = true;
	void refreshList();
});
</script>

<svelte:window onkeydown={handleEscape} />

{#snippet brand()}
 <div class="cabin-logo"><img src="/admin-cabin/star.webp" alt="" />JOJOSTAR</div>
{/snippet}
<div class="admin cabin" data-admin-theme={adminTheme}>
 {#if !authed}
 <div class="cabin-gate">
 <header>{@render brand()}<a href="/" data-no-swup>{i18n(Key.cabinBack)} ↗</a></header>
 <div class="cabin-pane">
 <div class="cabin-star"><img src="/admin-cabin/star.webp" alt="" /></div>
 <h1>{i18n(Key.cabinWelcome)}</h1>
 <p>{i18n(Key.cabinLogin)}</p>
 <button type="button" disabled={checking} onclick={() => editor.startLogin()}>
 {#if checking}<Loader2 class="spin" size={22} />正在检查登录服务…{:else}<Github size={25} />使用 GitHub 登录{/if}
 </button>
 {#if $editor.error}<p role="alert">{$editor.error}</p>{/if}
 <small><LockKeyhole size={16}/>{i18n(Key.cabinPrivate)}</small>
 </div>
 </div>
 {:else}
 {#if menu}<button class="cabin-mask" type="button" aria-label="关闭菜单" onclick={() => menu=false}></button>{/if}
 <aside class="cabin-nav" inert={!!(docLoading || doc || docError || queueOpen)} class:opened={menu}>
 {@render brand()}
 <nav aria-label="后台内容分类">
 <button type="button" class:active={home} onclick={()=>switchCollection("posts",true)}><img src="/admin-cabin/home.webp" alt=""/>{i18n(Key.cabinHome)}</button>
 {#each adminCollections as item (item.id)}
 <button type="button" class:active={!home && collectionId===item.id} onclick={()=>switchCollection(item.id)}><img src={"/admin-cabin/"+item.id+".webp"} alt=""/>{item.label}</button>
 {/each}
 </nav>
 <button class="cabin-house-preview" type="button" aria-haspopup="dialog" onclick={()=>{menu=false;houseOpen=true}}><ExternalLink size={18}/>{i18n(Key.cabinHouse)}</button>
 <a href="https://cloud.umami.is/" target="_blank" rel="noopener noreferrer"><ExternalLink size={18}/>Umami 统计</a>
 <a href="/" data-no-swup>←　{i18n(Key.cabinBack)}</a>
 </aside>
 <main class="cabin-main" inert={!!(docLoading || doc || docError || queueOpen || menu)}>
 <header class="cabin-bar">
 <button class="cabin-menu" type="button" aria-label="打开菜单" onclick={()=>menu=true}><Menu/></button>
 <h1>{home?i18n(Key.cabinHome):collection.label}</h1>
 {#if !isPrivateBoard}
 <label><Search size={18}/><input bind:this={search} type="search" bind:value={query} placeholder={"搜索"+collection.label+"或分类…"} /></label>
 <button type="button" aria-label="刷新列表" onclick={()=>refreshList(true)} disabled={listLoading}><RefreshCw size={18} class={listLoading?"spin":""}/></button>
 {/if}
 <button type="button" aria-label="切换昼夜" onclick={toggleTheme}>{#if adminTheme==="day"}<Moon size={19}/>{:else}<Sun size={19}/>{/if}</button>
 <button type="button" aria-label="待提交" onclick={()=>{batchError="";queueOpen=true}}><Files size={18}/><span>待提交</span>{queuedDrafts.length}</button>
 <img src="/admin-cabin/avatar.webp" alt=""/><strong>{$editor.identity?.name || $editor.identity?.login}</strong>
 </header>
 {#if isPrivateBoard}
 <div class="cabin-board">
 {#if collectionId==="status"}<AdminStatusBoard onNotify={notify}/>{:else}<AdminAnalyticsBoard/>{/if}
 </div>
 {:else}
 {#key home ? "home" : collectionId}
 <div class="cabin-scroll">
 {#if home && !query}
 <section class="cabin-banner" class:evening={adminTheme==="night" || hour>=18 || hour<6}>
 <button class="cabin-pets" type="button" aria-label="摸摸天心和开心" onclick={() => pet++}>
 {#key pet}
 {#if pet}<span aria-live="polite">{pet%2?"天心 · 喵～":"开心 · 汪！"}</span>{/if}
 {/key}
 </button>
 <h2>{hour<6||hour>=18?"晚上好":hour<12?"早上好":"下午好"}，Jojo</h2>
 <div><button type="button" onclick={()=>quickCreate("posts")}>＋ 写文章</button>
 <button type="button" onclick={()=>quickCreate("moments")}>记日记</button></div>
 </section>
 {/if}
 <AdminList {collection} entries={filtered} {recent} {queuedDrafts} home={home && !query} loading={listLoading} error={listError} {query} onSelect={openEntry} onCreate={startCreate} onRetry={()=>refreshList(true)} onAll={()=>switchCollection("posts")} onDraft={editQueuedDraft}/>
 </div>
 {/key}
 {/if}
 </main>
		{#if (docLoading || doc || docError) && !isPrivateBoard}
			<div class="cabin-overlay" role="presentation">
				<button type="button" class="cabin-backdrop" aria-label="关闭编辑器" onclick={closeEditor}></button>
				<div class="cabin-editor-sheet" role="dialog" aria-modal="true" aria-label={`${collection.label}编辑器`}>
					{#if docLoading}
						<div class="cabin-sheet-state"><Loader2 size={18} class="spin" /> 正在读取内容…</div>
					{:else if doc}
						<AdminEditor {collection} {doc} {isNew} path={selectedPath} error={docError} {saving} bind:category={draftCategory} onSave={isNew ? handleQueue : handleSave} onDelete={handleDelete} onClose={closeEditor} onMobileBack={closeEditor} />
					{:else}
						<div class="cabin-sheet-state is-error">{docError}<button type="button" onclick={closeEditor}>返回列表</button></div>
					{/if}
				</div>
			</div>
		{/if}
	{/if}

	{#if confettiOn}
		{#key confettiKey}
			<div class="admin__confetti" aria-hidden="true">
				{#each CONFETTI as piece}
					<i
						style:--c={piece.color}
						style:--d={piece.delay}
						style:--x={piece.x}
						style:--y={piece.y}
						style:--r={piece.rotate}
					></i>
				{/each}
			</div>
		{/key}
	{/if}

	{#if toast}
		<div class="admin__toast" role="status" aria-live="polite">{toast}</div>
	{/if}

	<AdminBatchQueue
		open={authed && queueOpen}
		items={queuedDrafts}
		submitting={batchSubmitting}
		error={batchError}
		onClose={() => (queueOpen = false)}
		onEdit={editQueuedDraft}
		onRemove={removeQueuedDraft}
		onClear={clearQueuedDrafts}
		onSubmit={submitQueuedDrafts}
	/>
</div>
