import { ScrollTrigger } from "gsap/ScrollTrigger";
import { mountHomeHero } from "@/utils/home-hero-controller";
import { homeAudio } from "@/utils/homecoming-audio";
import { requestScrollTriggerRefresh } from "@/utils/scroll-trigger-refresh";
import type { createWorld } from "./homecoming-world";

const pref = "jojostar:scene";
export function mountHomecoming(): () => void {
	const root = document.querySelector<HTMLElement>(".hc");
	const hero = document.querySelector<HTMLElement>("[data-home-hero]");
	const toggle = document.querySelector<HTMLButtonElement>(".hc-switch");
	const layer = root?.closest<HTMLElement>(".hc-layer");
	if (!root || !hero || !toggle || !layer?.showPopover) return mountHomeHero();
	const controller = new AbortController();
	const observer = new IntersectionObserver(([e]) => {
		toggle.hidden = !e.isIntersecting;
	});
	let cleanup: (() => void) | undefined;
	let home = true;
	try {
		home = localStorage.getItem(pref) !== "original";
	} catch {}
	const choose = (active: boolean) => {
		observer.disconnect();
		cleanup?.();
		home = active;
		root.hidden = !active;
		hero.classList.toggle("hc-off", active);
		toggle.textContent =
			(active ? toggle.dataset.old : toggle.dataset.new) ?? "";
		if (active)
			root.closest(".home-page")?.classList.remove("home-page--motion-pending");

		if (active) {
			layer.popover = "manual";
			layer.showPopover();
			toggle.hidden = false;
			cleanup = journey(
				root,
				() => choose(false),
				() => choose(true),
			);
		} else {
			if (layer.matches(":popover-open")) layer.hidePopover();
			layer.removeAttribute("popover");
			cleanup = mountHomeHero();
		}
		observer.observe(active ? root : hero);
		requestScrollTriggerRefresh(ScrollTrigger);
	};
	toggle.addEventListener(
		"click",
		() => {
			window.scrollTo({ top: 0, behavior: "instant" });
			choose(!home);
			try {
				localStorage.setItem(pref, home ? "home" : "original");
			} catch {}
		},
		{ signal: controller.signal },
	);
	choose(home);
	return () => {
		controller.abort();
		observer.disconnect();
		cleanup?.();
		if (layer.matches(":popover-open")) layer.hidePopover();
		layer.removeAttribute("popover");
		root.hidden = true;
		hero.classList.remove("hc-off");
		toggle.hidden = true;
	};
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
			console.warn("小屋加载失败，切回原版首页", error);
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
