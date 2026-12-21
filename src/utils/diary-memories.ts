import Key from "@/i18n/i18nKey";
import { i18n } from "@/i18n/translation";

function required<T extends Element = HTMLElement>(
	parent: ParentNode,
	selector: string,
): T {
	const node = parent.querySelector<T>(selector);
	if (!node) throw new Error(`日记页缺少元素 ${selector}`);
	return node;
}

function entryFrom(item: HTMLElement) {
	const {
		date = "",
		mood = "",
		preview = "",
		length,
		hour = "",
	} = item.dataset;
	const card = required<HTMLElement>(item, ".moment-card");
	const photos = Array.from(
		card.querySelectorAll<HTMLImageElement>("img.image-img[src]"),
		(image) => image.src,
	);
	return {
		id: card.id,
		tone: item.dataset.tone,
		date,
		mood,
		preview,
		hour,
		photos,
		size: Number(length ?? 0),
		month: date.slice(0, 7),
		text: Array.from(
			card.querySelectorAll(".moment-title, .moment-markdown"),
			(node) => node.textContent?.trim(),
		)
			.filter(Boolean)
			.join("\n"),
	};
}

type Entry = ReturnType<typeof entryFrom>;

function element<K extends keyof HTMLElementTagNameMap>(tag: K, text = "") {
	const node = document.createElement(tag);
	node.textContent = text;
	return node;
}

function periodLabel(value: string) {
	return value.length === 4
		? `${value} 年`
		: `${value.slice(0, 4)} 年 ${Number(value.slice(5))} 月`;
}

function sameDay(rows: Entry[], today: string) {
	const [year, month, day] = today.split("-").map(Number);
	return rows
		.filter((row) => {
			const [y, m, d] = row.date.split("-").map(Number);
			const offset = (year - y) * 12 + month - m;
			return (
				d === day &&
				(offset === 1 ||
					offset === 3 ||
					offset === 6 ||
					(offset > 0 && offset % 12 === 0))
			);
		})
		.reverse();
}

function frequency(values: string[]) {
	const counts = new Map<string, number>();
	for (const value of values)
		if (value) counts.set(value, (counts.get(value) ?? 0) + 1);
	return [...counts].sort((a, b) => b[1] - a[1]);
}

function pick(rows: Entry[], previous?: Entry) {
	const pool = rows.length > 1 ? rows.filter((row) => row !== previous) : rows;
	return pool[Math.floor(Math.random() * pool.length)];
}

function report(rows: Entry[], period: string) {
	const groups = new Map<string, Entry[]>();
	for (const row of rows) {
		const group = groups.get(row.month) ?? [];
		group.push(row);
		groups.set(row.month, group);
	}
	const peak = frequency(
		rows.map((row) => (period.length === 4 ? row.month : row.date)),
	)[0];
	const hour = frequency(rows.map((row) => row.hour))[0];
	const moods = frequency(rows.map((row) => row.mood));
	const longest = rows.reduce((a, b) => (a.size >= b.size ? a : b));
	const totals = [
		[i18n(Key.memoryEntries), rows.length],
		[i18n(Key.memoryDays), new Set(rows.map((row) => row.date)).size],
		[i18n(Key.memoryWords), rows.reduce((sum, row) => sum + row.size, 0)],
		[
			i18n(Key.memoryPhotos),
			rows.reduce((sum, row) => sum + row.photos.length, 0),
		],
	] as const;
	const highlights = [
		[
			i18n(Key.memoryPeak),
			(period.length === 4
				? `${Number(peak[0].slice(5))} 月`
				: `${Number(peak[0].slice(8))} 日`) +
				" · " +
				peak[1] +
				" 篇",
		],
		[i18n(Key.memoryHour), `${hour[0]}:00 – ${hour[0]}:59`],
		[i18n(Key.memoryLongest), `${longest.date} · ${longest.size} 字`],
	];
	const memories = Array.from(groups.values(), (group) =>
		pick(group),
	).reverse();
	return { period, totals, highlights, moods, memories };
}

// 只绘制统计与文字，不读取跨域照片像素。
function download(data: ReturnType<typeof report>) {
	const canvas = element("canvas");
	const lines = [
		...data.totals.map(([label, n]) => [label, n.toLocaleString("zh-CN")]),
		...data.highlights,
		...data.moods.map(([label, n]) => [label, `${n} 篇`]),
	];
	const height = 330 + lines.length * 64 + data.memories.length * 112;
	canvas.width = 1440;
	canvas.height = height * 2;
	const ctx = canvas.getContext("2d");
	if (!ctx) return;
	ctx.scale(2, 2);
	ctx.fillStyle = "rgb(248 246 238)";
	ctx.fillRect(0, 0, 720, height);
	const draw = (
		text: string,
		x: number,
		y: number,
		size: number,
		bold = false,
	) => {
		ctx.fillStyle = bold ? "rgb(39 65 60)" : "rgb(78 101 93)";
		ctx.font = `${(bold ? "bold " : "") + size}px sans-serif`;
		ctx.fillText(text, x, y);
	};
	draw(`JOJOSTAR   /   ${i18n(Key.memoryHeading)}`, 48, 66, 22);
	draw(periodLabel(data.period), 48, 144, 48, true);
	let y = 225;
	for (const [label, value] of lines) {
		draw(label, 48, y, 24);
		ctx.textAlign = "right";
		draw(value, 672, y, 26, true);
		ctx.textAlign = "left";
		y += 64;
	}
	for (const row of data.memories) {
		draw(row.date, 48, y + 16, 22, true);
		const text = row.preview || i18n(Key.memoryNoText);
		draw(
			Array.from(text).slice(0, 24).join("") +
				(Array.from(text).length > 24 ? "…" : ""),
			48,
			y + 60,
			24,
		);
		y += 112;
	}
	draw("jojocode.cn", 48, height - 40, 20);
	const link = element("a");
	link.download = `日记回顾-${data.period}.png`;
	link.href = canvas.toDataURL("image/png");
	link.click();
}

class DiaryMemories extends HTMLElement {
	private controller?: AbortController;

	disconnectedCallback() {
		this.controller?.abort();
		this.querySelector("dialog")?.close();
	}

	connectedCallback() {
		const controller = new AbortController();
		this.controller = controller;
		this.addEventListener(
			"diary:ready",
			() => {
				controller.abort();
				this.controller = new AbortController();
				this.setup(this.controller.signal);
			},
			{ signal: controller.signal },
		);
		requestAnimationFrame(() => {
			if (!controller.signal.aborted) this.setup(controller.signal);
		});
	}

	private setup(signal: AbortSignal) {
		const root = this.closest(".wx-layout");
		if (!root) return;
		const rows = Array.from(
			root.querySelectorAll<HTMLElement>(".wx-feed-item"),
			entryFrom,
		);
		if (!rows.length) return;
		const zone = root.querySelector<HTMLElement>("[data-zone]")?.dataset.zone;
		const today = new Intl.DateTimeFormat("sv-SE", { timeZone: zone }).format(
			new Date(),
		);
		const past = sameDay(rows, today);
		const recall = required<HTMLButtonElement>(this, ".dm-recall");
		const dialog = required<HTMLDialogElement>(this, "dialog");
		const select = required<HTMLSelectElement>(this, "select");
		const page = required<HTMLElement>(this, ".dm-page");
		const wall = required<HTMLElement>(this, ".dm-wall");
		const summary = required<HTMLElement>(this, ".dm-summary");
		const again = required<HTMLButtonElement>(this, "[data-again]");
		const noText = this.dataset.noText ?? "";
		let current: Entry | undefined;
		let index = 0;
		let data: ReturnType<typeof report> | undefined;
		let mode = "";
		recall.hidden = !past.length;
		if (past.length) required(recall, "span").textContent = past[0].date;
		select.replaceChildren();
		for (const key of new Set(
			rows.flatMap((row) => [row.date.slice(0, 4), row.month]),
		)) {
			select.add(new Option(periodLabel(key), key));
		}

		const photo = (src: string, row: Entry) => {
			const image = element("img");
			image.alt = `${row.date} · ${row.preview || noText}`;
			image.loading = "lazy";
			image.addEventListener(
				"error",
				() => image.replaceWith(element("span", this.dataset.photoError)),
				{ once: true },
			);
			image.src = src;
			return image;
		};

		const showPage = () => {
			current =
				mode === "recall" ? past[index++ % past.length] : pick(rows, current);
			again.hidden = (mode === "recall" ? past : rows).length < 2;
			const days = Math.round(
				(Date.parse(today) - Date.parse(current.date)) / 86400000,
			);
			page.replaceChildren(
				element(
					"small",
					[current.date, days > 0 ? `${days} 天前` : "", current.mood]
						.filter(Boolean)
						.join(" · "),
				),
			);
			if (current.photos[0]) page.append(photo(current.photos[0], current));
			page.append(element("p", current.text || noText));
			dialog.scrollTop = 0;
		};

		const showPhotos = () => {
			wall.replaceChildren();
			for (const row of rows)
				for (const src of row.photos) {
					const tile = element("button");
					tile.type = "button";
					tile.dataset.locate = row.id;
					tile.title = row.preview;
					tile.append(photo(src, row), element("time", row.date));
					wall.append(tile);
				}
			required<HTMLElement>(this, ".dm-empty").hidden =
				wall.childElementCount > 0;
		};

		const showReport = () => {
			data = report(
				rows.filter((row) => row.date.startsWith(select.value)),
				select.value,
			);
			const totals = element("div");
			totals.className = "dm-totals";
			for (const [label, value] of data.totals) {
				const cell = element("div");
				cell.append(
					element("b", value.toLocaleString("zh-CN")),
					element("small", label),
				);
				totals.append(cell);
			}
			summary.replaceChildren(totals);
			for (const [label, value] of data.highlights) {
				const line = element("p");
				line.append(element("span", label), element("strong", value));
				summary.append(line);
			}
			if (data.moods.length)
				summary.append(element("h3", i18n(Key.memoryMoods)));
			for (const [name, count] of data.moods) {
				const line = element("p");
				const bar = element("meter");
				bar.max = data.totals[0][1];
				bar.value = count;
				const tone = rows.find((row) => row.mood === name)?.tone;
				if (tone) bar.style.setProperty("--dm-tone", `var(--mood-${tone}-fg)`);
				bar.setAttribute("aria-label", name);
				line.append(
					element("span", name),
					bar,
					element("small", `${count} 篇`),
				);
				summary.append(line);
			}
			summary.append(element("h3", i18n(Key.memoryPicks)));
			for (const row of data.memories) {
				const link = element("button");
				link.type = "button";
				link.dataset.locate = row.id;
				link.append(
					element("time", row.date),
					element("span", row.preview || noText),
				);
				summary.append(link);
			}
		};

		select.addEventListener("change", showReport, { signal });
		this.addEventListener(
			"click",
			(event) => {
				const btn =
					event.target instanceof Element
						? event.target.closest("button")
						: null;
				if (!btn) return;
				const d = btn.dataset;
				if (d.mode) {
					mode = d.mode;
					index = 0;
					const panel = mode === "recall" ? "random" : mode;
					for (const section of dialog.querySelectorAll<HTMLElement>(
						"[data-panel]",
					))
						section.hidden = section.dataset.panel !== panel;
					required(dialog, "h2").textContent =
						btn.querySelector("strong")?.textContent ?? btn.textContent;
					if (panel === "random") showPage();
					if (panel === "photos") showPhotos();
					if (panel === "report") showReport();
					dialog.showModal();
					dialog.scrollTop = 0;
				} else if (btn.hasAttribute("data-close")) dialog.close();
				else if (btn.hasAttribute("data-again")) showPage();
				else if (btn.hasAttribute("data-save") && data) download(data);
				else {
					const id =
						d.locate ?? (btn.hasAttribute("data-read") ? current?.id : null);
					if (!id) return;
					dialog.close();
					root.dispatchEvent(new CustomEvent("diary:locate", { detail: id }));
				}
			},
			{ signal },
		);
	}
}
if (!customElements.get("diary-memories"))
	customElements.define("diary-memories", DiaryMemories);
