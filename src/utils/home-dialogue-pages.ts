/** 每次只展示约两行台词，保留完整字素，避免下一页以标点开头。 */
export function getDialoguePages(text: string): string[] {
	const segments = [
		...new Intl.Segmenter("zh-CN", { granularity: "grapheme" }).segment(text),
	].map((part) => part.segment);
	const pages: string[] = [];
	let start = 0;
	while (start < segments.length) {
		let end = Math.min(start + 32, segments.length);
		if (end < segments.length) {
			for (let cursor = end - 1; cursor >= start + 14; cursor -= 1) {
				if (/[，。！？；：]/u.test(segments[cursor])) {
					end = cursor + 1;
					break;
				}
			}
			while (end < segments.length && /^[，。！？；：、]/u.test(segments[end]))
				end += 1;
		}
		pages.push(segments.slice(start, end).join(""));
		start = end;
	}
	return pages.length ? pages : [""];
}
