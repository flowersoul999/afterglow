<script lang="ts">
import {
	ArrowRight,
	FolderOpen,
	Loader2,
	Plus,
	Search,
	Sparkles,
} from "lucide-svelte";
import type { AdminCollection } from "@/config/admin-collections";
import type { AdminEntry } from "@/utils/editor/content-repo";

interface Props {
	collection: AdminCollection;
	entries: AdminEntry[];
	loading: boolean;
	error: string;
	queuedCount: number;
	onSelect: (path: string) => void;
	onCreate: () => void;
	onOpenList: () => void;
}

let {
	collection,
	entries,
	loading,
	error,
	queuedCount,
	onSelect,
	onCreate,
	onOpenList,
}: Props = $props();
const featured = $derived(entries.slice(0, 3));
</script>

<section class="admin-universe" aria-label={`${collection.label}创作空间`}>
	<div class="admin-universe__shutter admin-universe__shutter--left" aria-hidden="true"></div>
	<div class="admin-universe__shutter admin-universe__shutter--right" aria-hidden="true"></div>
	<div class="admin-universe__texture" aria-hidden="true"></div>
	<header class="admin-universe__top">
		<span>JOJOSTAR / {collection.label}星系</span>
		<button type="button" class="admin-universe__queue-link" onclick={onOpenList}>
			<FolderOpen size={14} aria-hidden="true" />
			浏览全部 {entries.length} 条
		</button>
	</header>

	<div class="admin-universe__intro">
		<p class="admin-universe__eyebrow">CONTENT UNIVERSE · {collection.icon}</p>
		<h1>把灵感<span>送进星轨。</span></h1>
		<p class="admin-universe__lead">每条{collection.label}都是一颗星。点开卡片，继续写下它的故事。</p>
		<div class="admin-universe__actions">
			<button type="button" class="admin-universe__create" onclick={onCreate}>
				<Plus size={16} aria-hidden="true" /> 新建{collection.label}
			</button>
			<button type="button" class="admin-universe__browse" onclick={onOpenList}>
				<Search size={15} aria-hidden="true" /> 搜索全部
			</button>
		</div>
	</div>

	<div class="admin-universe__orbit" aria-hidden="true">
		<div class="admin-universe__orbit-inner"></div>
		<div class="admin-universe__planet"><Sparkles size={66} strokeWidth={1.2} /></div>
		<span>{entries.length} 颗内容星球 · 持续生长</span>
	</div>

	<div class="admin-universe__cards" aria-live="polite">
		{#if loading}
			<div class="admin-universe__loading"><Loader2 size={18} class="spin" /> 正在寻找内容星球…</div>
		{:else if error}
			<div class="admin-universe__loading is-error">{error}<button type="button" onclick={onOpenList}>查看列表</button></div>
		{:else if featured.length === 0}
			<div class="admin-universe__loading">这里还是一片空白，写下第一条{collection.label}吧。</div>
		{:else}
			{#each featured as entry, index (entry.path)}
				<button type="button" class={`admin-universe__card admin-universe__card--${index + 1}`} onclick={() => onSelect(entry.path)}>
					<span class="admin-universe__card-index">0{index + 1} / {entry.category || collection.label}</span>
					<strong>{entry.display}</strong>
					<span class="admin-universe__card-foot">继续编辑 <ArrowRight size={14} aria-hidden="true" /></span>
				</button>
			{/each}
		{/if}
	</div>

	<div class="admin-universe__footnote"><span class="admin-universe__asterisk">✳</span> {queuedCount} 条内容待提交 · 创作的每一步都会留下轨迹</div>
	<div class="admin-universe__ticker" aria-hidden="true"><span>✦ 记录一点想法　 ✦ 把日常写成故事　 ✦ 让内容慢慢生长　 ✦ 记录一点想法　 ✦ 把日常写成故事　 ✦ 让内容慢慢生长</span></div>
</section>
