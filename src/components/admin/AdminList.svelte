<script lang="ts">
import { ChevronRight, Folder, Loader2, RefreshCw } from "lucide-svelte";
import type { AdminCollection } from "@/config/admin-collections";
import Key from "@/i18n/i18nKey";
import { i18n } from "@/i18n/translation";
import type { QueuedDraft } from "@/utils/editor/batch-queue";
import type { AdminEntry } from "@/utils/editor/content-repo";

interface Props {
	collection: AdminCollection;
	entries: AdminEntry[];
	recent: string[];
	queuedDrafts: QueuedDraft[];
	home: boolean;
	loading: boolean;
	error: string;
	query: string;
	onSelect: (path: string) => void;
	onCreate: () => void;
	onRetry: () => void;
	onAll: () => void;
	onDraft: (draft: QueuedDraft) => void;
}
let {
	collection,
	entries,
	recent,
	queuedDrafts,
	home,
	loading,
	error,
	query,
	onSelect,
	onCreate,
	onRetry,
	onAll,
	onDraft,
}: Props = $props();
const visited = $derived(
	recent
		.map((path) => entries.find((e) => e.path === path))
		.filter((e): e is AdminEntry => !!e),
);
const rows = $derived(
	home ? (visited.length ? visited : entries.slice(0, 6)) : entries,
);
</script>

<section class="cabin-list">
 <header>
 {#if home}
 <h2>{visited.length?i18n(Key.cabinRecent):i18n(Key.cabinPosts)}</h2>
 <button type="button" onclick={onAll}>{i18n(Key.cabinBrowse)} →</button>
 {:else}
 <h2>{collection.label} <small>{entries.length}</small></h2>
 <button type="button" class="admin-btn admin-btn--primary" onclick={onCreate}>＋ 新建{collection.label}</button>
 {/if}
 </header>
 {#if home}
 {#each queuedDrafts.slice(-3).reverse() as draft (draft.id)}
 <button class="cabin-row" type="button" onclick={()=>onDraft(draft)}>
 <img src={"/admin-cabin/"+draft.collectionId+".webp"} alt="" />
 <strong>{draft.title}</strong><span>{draft.collectionLabel}</span><b>待提交</b><ChevronRight size={18}/>
 </button>
 {/each}
 {/if}
 {#if loading}
 <p><Loader2 size={16} class="spin"/> 正在读取内容…</p>
 {:else if error}
 <p role="alert">{error}<button type="button" onclick={onRetry}><RefreshCw size={16}/> 重试</button></p>
 {:else if !rows.length}
 <p>{query?"没有匹配的条目":"这个集合还是空的"}</p>
 {:else}
 {#each rows as entry,index (entry.path)}
 <button class="cabin-row" type="button" title={entry.path} onclick={()=>onSelect(entry.path)}>
 <img src={"/admin-cabin/scene"+index%5+".webp"} alt="" loading="lazy"/>
 <strong>{entry.display}</strong>
 <span><Folder size={16}/>{entry.category||collection.label}</span>
 {#if queuedDrafts.some(item=>item.mode==="update" && item.path===entry.path)}
 <b>待提交</b>
 {:else}
 <small>{(entry.size/1024).toFixed(1)} KB</small>
 {/if}
 <ChevronRight size={18}/>
 </button>
 {/each}
 {/if}
</section>
