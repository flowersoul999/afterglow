interface DiaryPayload {
	rows: Record<string, { title: string; html: string; assets: string[] }>;
	media: Record<string, { mime: string; bytes: string }>;
}

// 内容在打包前已按允许列表清洗，服务端验证密文完整性后才会返回。
export function revealDiary(payload: DiaryPayload, signal: AbortSignal): void {
	const urls = new Map<string, string>();
	const entries = Array.from(
		document.querySelectorAll<HTMLElement>(".moment-card"),
		(card) => {
			const row = payload.rows[card.id];
			const media = card.querySelectorAll<HTMLImageElement | HTMLVideoElement>(
				"[data-diary-media]",
			);
			if (
				!row ||
				row.assets.length !== media.length ||
				row.assets.some((key) => !payload.media[key])
			)
				throw new Error("日记版本不一致");
			return { card, row, media };
		},
	);
	signal.addEventListener(
		"abort",
		() => {
			for (const url of urls.values()) URL.revokeObjectURL(url);
		},
		{ once: true },
	);
	for (const [key, asset] of Object.entries(payload.media)) {
		const bytes = Uint8Array.from(atob(asset.bytes), (c) => c.charCodeAt(0));
		urls.set(key, URL.createObjectURL(new Blob([bytes], { type: asset.mime })));
	}
	for (const { card, row, media } of entries) {
		const title = card.querySelector<HTMLElement>(".moment-title");
		const content = card.querySelector<HTMLElement>(".moment-markdown-content");
		const body = card.querySelector<HTMLElement>(".diary-body");
		if (!title || !content || !body) continue;
		title.hidden = !row.title;
		title.textContent = row.title;
		content.innerHTML = row.html;
		media.forEach((image, index) => {
			const url = urls.get(row.assets[index]);
			if (!url) return;
			image.src = url;
			image.dataset.src = url;
		});
		const item = card.closest<HTMLElement>(".wx-feed-item");
		if (item) {
			const text = [row.title, content.textContent]
				.filter(Boolean)
				.join(" ")
				.replace(/\s+/gu, " ")
				.trim();
			item.dataset.preview = text.slice(0, 48);
			item.dataset.length = String(Array.from(text.replace(/\s/gu, "")).length);
			item.dataset.search += ` ${text.toLowerCase()}`;
		}
		body.inert = false;
	}
	document
		.querySelector("diary-memories")
		?.dispatchEvent(new Event("diary:ready"));
	document
		.querySelector("[data-moments-search]")
		?.dispatchEvent(new Event("input"));
}
