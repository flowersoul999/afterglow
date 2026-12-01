<script lang="ts">
import Key from "@i18n/i18nKey";
import { i18n } from "@i18n/translation";
import type { PracticeTopic } from "@utils/interview-recall";
import { onMount, tick } from "svelte";

let { topics }: { topics: PracticeTopic[] } = $props();
const notes = [Key.ivConcepts, Key.ivAlgorithms, Key.ivDatabase, Key.ivDebrief];
let category = $state("");
let selected = $state("");
let review = $state<string[]>([]);
let last = $state("");
let reveal = $state(false);
let dialog = $state<HTMLDialogElement>();
let queue = $state<string[]>([]);
const topicsWithCards = $derived(
	topics.map((topic) => ({
		...topic,
		cards: topic.groups.flatMap((group) =>
			group.cards.map((card) => ({
				...card,
				group: group.name,
				category: topic.name,
			})),
		),
	})),
);
const all = $derived(topicsWithCards.flatMap((topic) => topic.cards));
const topic = $derived(topicsWithCards.find((item) => item.name === category));
const saved = $derived(all.filter((item) => review.includes(item.url)));
const card = $derived(all.find((item) => item.url === selected));
const position = $derived(queue.indexOf(selected));
const key = "jojo-interview-practice-v1";

onMount(() => {
	try {
		const value = JSON.parse(localStorage.getItem(key) || "{}");
		if (Array.isArray(value.review))
			review = value.review.filter((id: unknown) => typeof id === "string");
		if (typeof value.last === "string") last = value.last;
	} catch {
		/* 无法读取时从本次练习开始 */
	}
});

function remember() {
	try {
		localStorage.setItem(key, JSON.stringify({ review, last }));
	} catch {
		/* 本次练习仍可使用 */
	}
}
async function choose(url: string) {
	selected = url;
	last = url;
	reveal = false;
	remember();
	await tick();
	if (!dialog?.isConnected) return;
	dialog.scrollTop = 0;
	if (!dialog.open) dialog.showModal();
}
function start(url: string, urls: string[]) {
	queue = urls;
	choose(url);
}
function resume() {
	const previous = all.find((item) => item.url === last);
	if (!previous) return;
	category = previous.category;
	start(
		last,
		all.filter((item) => item.category === category).map((item) => item.url),
	);
}
function toggleReview() {
	review = review.includes(selected)
		? review.filter((id) => id !== selected)
		: [...review, selected];
	remember();
}
</script>

<section class="iv-desk card-base">
	<header class="iv-desk-head">
		<h1>{i18n(Key.ivTitle)}</h1>
		<p>{i18n(Key.ivIntro)}</p>
	</header>
	<div class="iv-topics">
		{#each topicsWithCards as item, i (item.name)}
			<button class="iv-topic" class:active={category === item.name} aria-pressed={category === item.name} onclick={() => category = item.name}>
				<span class="iv-topic-name">{item.name}</span>
				<span class="iv-topic-meta">{item.cards.length} {i18n(Key.ivEntries)} <span aria-hidden="true">↗</span></span>
				{#if notes[i]}<span class="iv-topic-note">{i18n(notes[i])}</span>{/if}
			</button>
		{/each}
	</div>
	<div class="iv-tools">
		{#if all.some(item => item.url === last)}<button onclick={resume}>{i18n(Key.ivResume)}</button>{/if}
		{#if saved.length}<button aria-pressed={category === "@review"} onclick={() => category = "@review"}>{i18n(Key.ivReview)} · {saved.length}</button>{/if}
	</div>
	{#if topic || category === "@review"}
		<section class="iv-catalog">
			<h2>{topic?.name ?? i18n(Key.ivReview)}</h2>
			{#each (topic?.groups ?? [{ name: "", cards: saved }]) as group}
				{#if group.name}<h3>{group.name}</h3>{/if}
				{#each group.cards as item, i (item.url)}
					<button class="iv-row" aria-haspopup="dialog" onclick={() => start(item.url, (topic?.cards ?? saved).map(c => c.url))}>
						<span>{String(i + 1).padStart(2,"0")}</span>{item.title}<b aria-hidden="true">›</b>
					</button>
				{/each}
			{/each}
			{#if !(topic?.cards ?? saved).length}<p>{i18n(Key.ivEmpty)}</p>{/if}
		</section>
	{/if}
</section>

<dialog class="iv-drawer" bind:this={dialog} aria-labelledby="iv-current-title">
	{#if card}
		<header><span>{card.category} / {card.group}</span><button onclick={() => dialog?.close()}>{i18n(Key.ivClose)} ×</button></header>
		<article aria-live="polite">
			<small>{position + 1} / {queue.length}</small>
			<h2 id="iv-current-title">{card.title}</h2>
			{#if card.prompt}<p>{card.prompt}</p>{/if}
			{#if card.category === "面试总结" || reveal}
				<div class="iv-answer">{card.answer || i18n(Key.ivReadFull)}</div>
				<a class="iv-full" href={card.url} onclick={() => dialog?.close()}>{i18n(Key.ivFull)} ↗</a>
			{:else}
				<button class="iv-primary" onclick={() => reveal = true}>{i18n(Key.ivReveal)}</button>
			{/if}
		</article>
		<footer>
			<button aria-pressed={review.includes(selected)} onclick={toggleReview}>{i18n(review.includes(selected) ? Key.ivSaved : Key.ivMark)}</button>
			{#if position + 1 < queue.length}<button onclick={() => choose(queue[position + 1])}>{i18n(Key.ivNext)} →</button>
			{:else}<button onclick={() => dialog?.close()}>{i18n(Key.ivFinish)}</button>{/if}
		</footer>
	{/if}
</dialog>
