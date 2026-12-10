/**
 * 移动端首页（HomeMobile）的对话框控制器。
 *
 * 桌面首屏那套角色气泡是「贴纸 + 想法泡泡」的版式，搬不上手机：左下角角色会和
 * 底部 Dock 抢位置。手机端使用缎带名牌、可点击的打字正文与底部工具栏，
 * 整块放在简介下方，不遮统计与 Dock。
 *
 * 文案与节奏取自 `homeConfig.hero.dialogue`：`mobileLines` 优先、`lines` 回退，`speakers.host`
 * 提供名牌，`typingSpeed` / `autoDelay` 控制打字与自动播放停顿。
 *
 * 行为约定：
 * - 点正文或「下一句」：正在打字则先补全当前句，已打完则切下一句（末句后回到首句）；
 * - 点播放/暂停：自动播放开关，暂停后停在当前句，不打断已排队的定时器；
 * - 点关闭：整块收起，再点头像重新展开（从头播当前句）；
 * - 点分享：优先系统分享面板，不支持时复制链接并短暂改写按钮文案；
 * - reduced-motion：不打字（直接整句呈现）也不自动播放，交互按钮照常可用。
 */

const DEFAULT_TYPING_SPEED = 45;
const DEFAULT_AUTO_DELAY = 1600;
/** 分享成功后「下一句」按钮临时显示的时长 */
const COPIED_FEEDBACK_MS = 1600;

function parseLines(raw: string | undefined): string[] {
	if (!raw) return [];
	try {
		const parsed: unknown = JSON.parse(raw);
		if (!Array.isArray(parsed)) return [];
		return parsed.filter(
			(line): line is string =>
				typeof line === "string" && line.trim().length > 0,
		);
	} catch {
		return [];
	}
}

export function initHomeMobileDialogue(root: HTMLElement): () => void {
	const panel = root.querySelector<HTMLElement>("[data-mobile-dialogue]");
	const textNode = panel?.querySelector<HTMLElement>("[data-dialogue-text]");
	const avatarToggle = root.querySelector<HTMLElement>("[data-avatar-toggle]");
	const nextButton = panel?.querySelector<HTMLElement>(
		'[data-dialogue-action="next"]',
	);
	const nextLabelNode = panel?.querySelector<HTMLElement>(
		"[data-dialogue-next-label]",
	);
	const autoButton = panel?.querySelector<HTMLElement>(
		'[data-dialogue-action="auto"]',
	);
	if (!panel || !textNode || !nextButton || !nextLabelNode)
		return () => undefined;

	const lines = parseLines(panel.dataset.lines);
	if (lines.length === 0) return () => undefined;

	const typingSpeed = Number(panel.dataset.typingSpeed) || DEFAULT_TYPING_SPEED;
	const autoDelay = Number(panel.dataset.autoDelay) || DEFAULT_AUTO_DELAY;
	const nextLabel = nextLabelNode.textContent ?? "";
	const copiedLabel = panel.dataset.copiedLabel ?? nextLabel;
	const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
	const controller = new AbortController();
	const { signal } = controller;

	let index = 0;
	/** 当前句拆成字素，避免 emoji / 组合字被切开 */
	let glyphs: string[] = [];
	let glyphNodes: HTMLSpanElement[] = [];
	let typedCount = 0;
	let isAuto = false;
	let isOpen = panel.dataset.open !== "false";
	let typingTimer = 0;
	let holdTimer = 0;
	let feedbackTimer = 0;
	let transitionTimer = 0;
	const graphemes = new Intl.Segmenter("zh-CN", { granularity: "grapheme" });
	const words = new Intl.Segmenter("zh-CN", { granularity: "word" });

	/** 清掉所有排队中的定时器：切句、收起、卸载都要走这里，否则会叠加打字 */
	const clearTimers = () => {
		window.clearInterval(typingTimer);
		window.clearTimeout(holdTimer);
		window.clearTimeout(transitionTimer);
		typingTimer = 0;
		holdTimer = 0;
		transitionTimer = 0;
		delete panel.dataset.exiting;
	};

	const resetNextLabel = () => {
		window.clearTimeout(feedbackTimer);
		feedbackTimer = 0;
		nextLabelNode.textContent = nextLabel;
	};

	/** 整句打完（或快进）之后的自动播放停靠；暂停/收起状态下不排队 */
	const scheduleAutoAdvance = () => {
		window.clearTimeout(holdTimer);
		if (!isAuto || !isOpen || reducedMotion.matches) return;
		holdTimer = window.setTimeout(() => {
			advanceLine();
		}, autoDelay);
	};

	const revealGlyph = (instant = false) => {
		const node = glyphNodes[typedCount];
		if (!node) return;
		if (instant) node.style.animation = "none";
		node.classList.add("is-revealed");
		typedCount += 1;
	};

	const finishTyping = () => {
		window.clearInterval(typingTimer);
		typingTimer = 0;
		while (typedCount < glyphs.length) revealGlyph(true);
		delete panel.dataset.typing;
		scheduleAutoAdvance();
	};

	const typeLine = () => {
		clearTimers();
		const line = lines[index] ?? "";
		glyphs = [];
		glyphNodes = [];
		typedCount = 0;
		panel.dataset.lineIndex = String(index);
		textNode.closest("button")?.setAttribute("aria-label", line);
		const fragment = document.createDocumentFragment();
		let wordNode: HTMLSpanElement | null = null;
		// 按词分组，句末标点跟着前一个词，避免逐字动画让逗号掉到行首。
		for (const part of words.segment(line)) {
			if (!wordNode || part.isWordLike || !/^[\p{P}\s]+$/u.test(part.segment)) {
				wordNode = document.createElement("span");
				wordNode.className = "home-mobile-dialogue__word";
				fragment.append(wordNode);
			}
			for (const { segment } of graphemes.segment(part.segment)) {
				const node = document.createElement("span");
				node.className = "home-mobile-dialogue__glyph";
				node.textContent = segment;
				node.setAttribute("aria-hidden", "true");
				node.style.setProperty(
					"--glyph-delay",
					`${(glyphs.length % 7) * 12}ms`,
				);
				node.style.setProperty(
					"--glyph-tilt",
					`${((glyphs.length % 5) - 2) * 3}deg`,
				);
				wordNode.append(node);
				glyphs.push(segment);
				glyphNodes.push(node);
			}
		}
		textNode.replaceChildren(fragment);
		if (reducedMotion.matches || typingSpeed <= 0) {
			finishTyping();
			return;
		}
		panel.dataset.typing = "true";
		typingTimer = window.setInterval(() => {
			revealGlyph();
			if (typedCount >= glyphs.length) finishTyping();
		}, typingSpeed);
	};

	const advanceLine = () => {
		if (transitionTimer) return;
		clearTimers();
		const next = () => {
			index = (index + 1) % lines.length;
			typeLine();
		};
		if (reducedMotion.matches) {
			next();
			return;
		}
		for (const node of glyphNodes) node.style.removeProperty("animation");
		panel.dataset.exiting = "true";
		transitionTimer = window.setTimeout(next, 310);
	};

	const showNext = () => {
		// 还在打字时先补全，避免「想看完整句」要多点两下
		if (typingTimer !== 0) {
			finishTyping();
			return;
		}
		advanceLine();
	};

	const setOpen = (open: boolean) => {
		if (isOpen === open) return;
		isOpen = open;
		panel.dataset.open = String(open);
		avatarToggle?.setAttribute("aria-expanded", String(open));
		// 头像按钮的可读名跟着状态走：展开时「收起对话」，收起后改成「展开对话」
		const label = open
			? avatarToggle?.dataset.labelCollapse
			: avatarToggle?.dataset.labelExpand;
		if (label) avatarToggle?.setAttribute("aria-label", label);
		if (!open) {
			clearTimers();
			return;
		}
		typeLine();
	};

	const setAuto = (value: boolean) => {
		isAuto = value;
		panel.dataset.auto = String(value);
		autoButton?.setAttribute("aria-pressed", String(value));
		if (!value) {
			window.clearTimeout(holdTimer);
			return;
		}
		// 当前句已打完时立刻续上停靠，不必等下一次交互
		if (typingTimer === 0) scheduleAutoAdvance();
	};

	const flashCopied = () => {
		window.clearTimeout(feedbackTimer);
		nextLabelNode.textContent = copiedLabel;
		feedbackTimer = window.setTimeout(resetNextLabel, COPIED_FEEDBACK_MS);
	};

	const share = async () => {
		const url = window.location.href;
		const shareData = { title: document.title, url };
		if (typeof navigator.share === "function") {
			try {
				await navigator.share(shareData);
			} catch {
				// 用户主动取消不算失败，不要退回复制（会显得自作主张）
			}
			return;
		}
		try {
			await navigator.clipboard.writeText(url);
			flashCopied();
		} catch {
			// 剪贴板被拒（非安全上下文 / 无权限）：静默，不打断对话
		}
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
					break;
				case "share":
					void share();
					break;
			}
		},
		{ signal },
	);

	avatarToggle?.addEventListener("click", () => setOpen(!isOpen), { signal });

	// 系统「减少动态效果」在会话中途切换时，打字动画要能立刻收口
	reducedMotion.addEventListener(
		"change",
		() => {
			if (reducedMotion.matches && isOpen) {
				clearTimers();
				finishTyping();
			}
		},
		{ signal },
	);

	// auto 面板默认不自动播放：让访客读得完一句再自己点「下一句」，
	// 想循环播再按播放键；初次进入只播当前句的打字动画
	setAuto(false);
	if (isOpen) typeLine();

	return () => {
		controller.abort();
		clearTimers();
		resetNextLabel();
		delete panel.dataset.typing;
		panel.dataset.open = "true";
		panel.dataset.auto = "false";
		avatarToggle?.setAttribute("aria-expanded", "true");
		textNode.textContent = "";
		glyphs = [];
		glyphNodes = [];
		typedCount = 0;
		index = 0;
	};
}
