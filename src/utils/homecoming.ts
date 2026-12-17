import { homeAudio } from "@/utils/homecoming-audio";
import type { createWorld } from "./homecoming-world";

// 仅由已登录的站长后台按需调用，预览不写入首页偏好。
export function previewHouse(
	onClose: () => void,
	onError: () => void,
): () => void {
	const source = document.querySelector<HTMLTemplateElement>(
		"#cabin-house-template",
	);
	const dialog = source?.content.querySelector("dialog")?.cloneNode(true) as
		| HTMLDialogElement
		| undefined;
	const root = dialog?.querySelector<HTMLElement>(".hc");
	const back = dialog?.querySelector<HTMLButtonElement>(".hc-switch");
	if (!dialog || !root || !back) throw new Error("未找到小屋预览模板");
	const controller = new AbortController();
	const { signal } = controller;
	let cleanup: (() => void) | undefined;
	function stop() {
		if (signal.aborted) return;
		controller.abort();
		cleanup?.();
		dialog?.close();
		dialog?.remove();
	}
	const close = () => {
		stop();
		onClose();
	};
	const fail = () => {
		stop();
		onError();
	};
	const start = () => {
		cleanup?.();
		cleanup = journey(root, fail, start);
	};
	const wide = matchMedia("(min-width: 769px)");
	if (!wide.matches) {
		close();
		return stop;
	}
	wide.addEventListener("change", close, { signal });
	back.addEventListener("click", close, { signal });
	dialog.addEventListener("close", close, { signal });
	dialog.addEventListener(
		"cancel",
		(e) => {
			if (root.querySelector(".hc-game:not([hidden])")) e.preventDefault();
		},
		{ signal },
	);
	document.body.append(dialog);
	try {
		dialog.showModal();
		start();
		back.focus();
	} catch {
		fail();
	}
	return stop;
}

function journey(root: HTMLElement, fallback: () => void, reset: () => void) {
	const controller = new AbortController();
	const { signal } = controller;
	const get = (s: string) => root.querySelector<HTMLElement>(s) as HTMLElement;
	const cue = get(".hc-hint");
	const game = get(".hc-game");
	const canvas = get("canvas") as HTMLCanvasElement;
	const tips = JSON.parse(root.dataset.tips ?? "{}");
	const reduce = matchMedia("(prefers-reduced-motion:reduce)").matches;
	let world: ReturnType<typeof createWorld> | undefined;
	let sound: ReturnType<typeof homeAudio> | undefined;
	let frame = 0;
	let last = 0;
	let pat = 0;
	let active = 0;
	let hideCue = 0;
	const original = root.cloneNode(true) as HTMLElement;
	const say = (key: string) => {
		cue.textContent = tips[key];
		clearTimeout(hideCue);
		hideCue = window.setTimeout(() => {
			cue.textContent = "";
		}, 2300);
	};

	function draw(now: number) {
		if (signal.aborted || document.hidden || !world) return;
		const dt = Math.min(0.1, (now - last) / 1000);
		last = now;
		pat = Math.max(0, pat - dt * 1.3);
		const state = world.update(dt, pat, root.classList.contains("hc-dim"));
		active = state.zone;
		if (state.moving) root.classList.add("hc-walked");
		root.dataset.index = String(active);
		sound?.update(active * 3, state.moving ? 1 : 0);
		frame = requestAnimationFrame(draw);
	}
	const clear = () => world?.keys.clear();
	window.addEventListener("blur", clear, { signal });
	document.addEventListener(
		"visibilitychange",
		() => {
			clear();
			sound?.mute(document.hidden);
			cancelAnimationFrame(frame);
			if (!document.hidden) frame = requestAnimationFrame(draw);
		},
		{ signal },
	);
	window.addEventListener("resize", () => world?.resize(), { signal });
	window.addEventListener(
		"keydown",
		(e) => {
			if (e.code === "Escape") {
				if (!game.hidden) e.preventDefault();
				game.hidden = true;
				clear();
				return;
			}
			if (
				!game.hidden ||
				e.ctrlKey ||
				e.metaKey ||
				e.altKey ||
				!world ||
				!/^Key[WASD]$|^Arrow(Left|Right|Up|Down)$/.test(e.code)
			)
				return;
			if (
				e.target instanceof HTMLElement &&
				e.target.matches("input,textarea,[contenteditable=true]")
			)
				return;
			e.preventDefault();
			world.keys.add(e.code);
		},
		{ signal },
	);
	window.addEventListener("keyup", (e) => world?.keys.delete(e.code), {
		signal,
	});
	let px = 0;
	let py = 0;
	canvas.addEventListener(
		"pointerdown",
		(e) => {
			if (e.button !== 0) return;
			px = e.clientX;
			py = e.clientY;
			canvas.setPointerCapture(e.pointerId);
		},
		{ signal },
	);
	canvas.addEventListener(
		"pointermove",
		(e) => {
			if (!canvas.hasPointerCapture(e.pointerId)) return;
			world?.look((e.clientX - px) * 0.004, (e.clientY - py) * 0.004);
			px = e.clientX;
			py = e.clientY;
		},
		{ signal },
	);
	root.addEventListener(
		"click",
		(event) => {
			const target = (event.target as Element).closest<HTMLElement>(
				"[data-action]",
			);
			if (!target) return;
			const action = target.dataset.action ?? "";
			if (action.startsWith("/")) return;
			switch (action) {
				case "skip":
					reset();
					return;
				case "sound":
					if (sound) {
						sound.stop();
						sound = undefined;
					} else {
						sound = homeAudio();
						if (!active) sound.bark();
					}
					target.setAttribute("aria-pressed", String(!!sound));
					break;
				case "explore":
					target.setAttribute(
						"aria-pressed",
						String(root.classList.toggle("hc-show")),
					);
					break;
				case "record":
					document
						.querySelector<HTMLButtonElement>(".music-player__btn--play")
						?.click();
					break;
				case "lamp":
					root.classList.toggle("hc-dim");
					break;
				case "play":
					clear();
					game.hidden = false;
					for (const star of game.querySelectorAll<HTMLButtonElement>(
						'[data-action="star"]',
					))
						star.hidden = false;
					break;
				case "star":
					target.hidden = true;
					if (!game.querySelector('[data-action="star"]:not([hidden])')) {
						game.hidden = true;
						say("win");
					}
					break;
				case "close":
					game.hidden = true;
					break;
				case "fly": {
					const plane = document.createElement("i");
					plane.className = "hc-plane";
					plane.textContent = "➤";
					root.append(plane);
					plane.addEventListener("animationend", () => plane.remove(), {
						once: true,
						signal,
					});
					break;
				}
				default:
					pat = 1;
					if (action === "dog") sound?.bark();
					say(action);
			}
		},
		{ signal },
	);
	void import("./homecoming-world")
		.then(({ createWorld }) => {
			if (signal.aborted) return;
			world = createWorld(root, canvas, reduce);
			last = performance.now();
			draw(last);
			root.classList.add("hc-ready");
		})
		.catch((error) => {
			console.warn("小屋预览加载失败", error);
			if (!signal.aborted) fallback();
		});
	return () => {
		controller.abort();
		cancelAnimationFrame(frame);
		clearTimeout(hideCue);
		sound?.stop();
		world?.dispose();
		root.replaceChildren(...Array.from(original.childNodes));
		root.className = "hc";
		delete root.dataset.index;
	};
}
