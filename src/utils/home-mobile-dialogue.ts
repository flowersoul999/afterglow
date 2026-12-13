/**
 * 手机首页的米塔对话。正文随时点按换句，自动播放等最后一个字落稳后再计时。
 * 台词先整句排版，避免逐字出现时反复换行。减少动态时保留手动切句和播放。
 */
const DEFAULT_TYPING_SPEED = 45;
const DEFAULT_AUTO_DELAY = 1600;
const FEEDBACK_MS = 2000;

function parseLines(
	raw: string | undefined,
): { text: string; mood: string; hat?: boolean }[] {
	if (!raw) return [];
	try {
		const parsed: unknown = JSON.parse(raw);
		if (!Array.isArray(parsed)) return [];
		return parsed.filter(
			(line) => typeof line?.text === "string" && line.text.trim().length > 0,
		);
	} catch {
		return [];
	}
}

const segmenter =
	typeof Intl.Segmenter === "function"
		? new Intl.Segmenter("zh-CN", { granularity: "grapheme" })
		: null;

function renderFallingText(target: HTMLElement, line: string, speed: number) {
	const glyphs = segmenter
		? Array.from(segmenter.segment(line), (part) => part.segment)
		: Array.from(line);
	const fragment = document.createDocumentFragment();
	let delay = 0;
	let previous = "";
	for (const glyph of glyphs) {
		// 单字需要独立做位移动画，开、闭标点则和相邻文字一起换行。
		const join =
			/^[，。！？、：；…—」）”》]/u.test(glyph) || /[「（“《]$/u.test(previous);
		if (!join || !fragment.lastElementChild) {
			fragment.append(document.createElement("span"));
		}
		const letter = document.createElement("span");
		letter.textContent = glyph;
		letter.style.animationDelay = `${delay}ms`;
		fragment.lastElementChild?.append(letter);

		delay += speed;
		if (/[，、：]/u.test(glyph)) delay += 75;
		if (/[。！？…]/u.test(glyph)) delay += 130;
		previous = glyph;
	}
	target.replaceChildren(fragment);
}

export function initHomeMobileDialogue(root: HTMLElement): () => void {
	const panel = root.querySelector<HTMLElement>("[data-mobile-dialogue]");
	const textNode = panel?.querySelector<HTMLElement>("[data-dialogue-text]");
	const avatarToggle = root.querySelector<HTMLElement>("[data-avatar-toggle]");
	const nextButton = panel?.querySelector<HTMLButtonElement>(
		'[data-dialogue-action="next"]',
	);
	const feedback = panel?.querySelector<HTMLElement>(
		"[data-dialogue-feedback]",
	);
	const autoButton = panel?.querySelector<HTMLButtonElement>(
		'[data-dialogue-action="auto"]',
	);
	if (!panel || !textNode || !nextButton) return () => undefined;

	const lines = parseLines(panel.dataset.lines);
	if (lines.length === 0) return () => undefined;

	const typingSpeed = Number(panel.dataset.typingSpeed ?? DEFAULT_TYPING_SPEED);
	const autoDelay = Number(panel.dataset.autoDelay) || DEFAULT_AUTO_DELAY;
	const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
	const controller = new AbortController();
	const { signal } = controller;

	let index = 0;
	let isAuto = false;
	let isOpen = panel.dataset.open !== "false";
	let holdTimer = 0;
	let feedbackTimer = 0;

	const resetFeedback = () => {
		window.clearTimeout(feedbackTimer);
		if (feedback) feedback.textContent = "";
	};

	const scheduleAutoAdvance = () => {
		window.clearTimeout(holdTimer);
		if (!isAuto || !isOpen || panel.dataset.typing) return;
		holdTimer = window.setTimeout(showNext, autoDelay);
	};

	const showLine = () => {
		window.clearTimeout(holdTimer);
		const { text: line, mood, hat } = lines[index];
		panel.dataset.mood = mood;
		panel.toggleAttribute("data-hat", !!hat);
		panel.dataset.lineIndex = String(index);
		// 读屏按句朗读，避免把每个单字当成独立文本。
		nextButton.setAttribute("aria-label", line);
		if (reducedMotion.matches || !(typingSpeed > 0)) {
			delete panel.dataset.typing;
			textNode.textContent = line;
			scheduleAutoAdvance();
			return;
		}
		panel.dataset.typing = "true";
		renderFallingText(textNode, line, typingSpeed);
	};

	function showNext() {
		index = (index + 1) % lines.length;
		showLine();
	}

	textNode.addEventListener(
		"animationend",
		(event) => {
			if (event.target !== textNode.lastElementChild?.lastElementChild) return;
			delete panel.dataset.typing;
			scheduleAutoAdvance();
		},
		{ signal },
	);

	const setAuto = (value: boolean) => {
		isAuto = value;
		panel.dataset.auto = String(value);
		autoButton?.setAttribute("aria-pressed", String(value));
		scheduleAutoAdvance();
	};

	const setOpen = (open: boolean) => {
		isOpen = open;
		panel.dataset.open = String(open);
		avatarToggle?.setAttribute("aria-expanded", String(open));
		const label = open
			? avatarToggle?.dataset.labelCollapse
			: avatarToggle?.dataset.labelExpand;
		if (label) avatarToggle?.setAttribute("aria-label", label);
		if (open) {
			showLine();
		} else {
			setAuto(false);
			resetFeedback();
			delete panel.dataset.typing;
			textNode.textContent = lines[index].text;
		}
	};

	const share = async () => {
		const url = window.location.href;
		let message = panel.dataset.copiedLabel;
		try {
			if (navigator.share) {
				await navigator.share({ title: document.title, url });
				return;
			}
			await navigator.clipboard.writeText(url);
		} catch (error) {
			if (error instanceof DOMException && error.name === "AbortError") return;
			message = panel.dataset.errorLabel;
		}
		if (signal.aborted || !isOpen || !feedback || !message) return;
		resetFeedback();
		feedback.textContent = message;
		feedbackTimer = window.setTimeout(resetFeedback, FEEDBACK_MS);
	};

	panel.addEventListener(
		"click",
		(event) => {
			const trigger = (event.target as Element | null)?.closest<HTMLElement>(
				"[data-dialogue-action]",
			);
			if (!trigger) return;
			switch (trigger.dataset.dialogueAction) {
				case "next":
					showNext();
					break;
				case "auto":
					setAuto(!isAuto);
					break;
				case "close":
					setOpen(false);
					avatarToggle?.focus({ preventScroll: true });
					break;
				case "share":
					void share();
					break;
			}
		},
		{ signal },
	);

	avatarToggle?.addEventListener("click", () => setOpen(!isOpen), { signal });

	reducedMotion.addEventListener(
		"change",
		() => {
			if (reducedMotion.matches && isOpen) showLine();
		},
		{ signal },
	);

	setAuto(false);
	if (isOpen) showLine();

	return () => {
		controller.abort();
		window.clearTimeout(holdTimer);
		resetFeedback();
		delete panel.dataset.typing;
		panel.dataset.open = "true";
		panel.dataset.auto = "false";
		avatarToggle?.setAttribute("aria-expanded", "true");
		if (avatarToggle?.dataset.labelCollapse) {
			avatarToggle.setAttribute(
				"aria-label",
				avatarToggle.dataset.labelCollapse,
			);
		}
		nextButton.removeAttribute("aria-label");
		textNode.textContent = lines[0].text;
	};
}
