import { ScrollTrigger } from "gsap/ScrollTrigger";
import { mountHomeHero } from "@/utils/home-hero-controller";
import { homeAudio } from "@/utils/homecoming-audio";
import type { makePets, Pose } from "@/utils/homecoming-pets";
import { requestScrollTriggerRefresh } from "@/utils/scroll-trigger-refresh";

const pref = "jojostar:scene";
const stops = [0, 1.96, 2.95, 3.91, 4.84, 5.88];
const clamp = (x: number) => Math.max(0, Math.min(1, x));
function ease(a: number, b: number, p: number) {
	const u = clamp((p - a) / (b - a));
	return u * u * (3 - 2 * u);
}
export function mountHomecoming(): () => void {
	const root = document.querySelector<HTMLElement>(".hc");
	const hero = document.querySelector<HTMLElement>("[data-home-hero]");
	const toggle = document.querySelector<HTMLButtonElement>(".hc-switch");
	if (!root || !hero || !toggle) return mountHomeHero();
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
		toggle.textContent = `⇄　${active ? toggle.dataset.old : toggle.dataset.new}`;
		if (active)
			root.closest(".home-page")?.classList.remove("home-page--motion-pending");
		cleanup = active ? journey(root) : mountHomeHero();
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
		root.hidden = true;
		hero.classList.remove("hc-off");
		toggle.hidden = true;
	};
}

function journey(root: HTMLElement) {
	const controller = new AbortController();
	const { signal } = controller;
	const get = (s: string) => root.querySelector<HTMLElement>(s) as HTMLElement;
	const shots = Array.from(root.querySelectorAll<HTMLElement>(".hc-shot"));
	const nav = root.querySelectorAll(".hc-nav i");
	const sets = shots.map((s) => s.querySelector(".hc-set") as HTMLElement);
	const cue = get(".hc-hint");
	const game = get(".hc-game");
	const canvas = get("canvas") as HTMLCanvasElement;
	const tips = JSON.parse(root.dataset.tips ?? "{}");
	const reduce = matchMedia("(prefers-reduced-motion:reduce)").matches;
	const dogButton = get('.hc-pet[data-action="dog"]');
	const catButton = get('.hc-pet[data-action="cat"]');
	let pets: Awaited<ReturnType<typeof makePets>> | undefined;
	let sound: ReturnType<typeof homeAudio> | undefined;
	let p = 0;
	let goal = 0;
	let active = -1;
	let frame = 0;
	let clock = 0;
	let elapsed = 0;
	let pat = 0;
	let last = 0;
	let pointerDirty = false;
	let mx = 0;
	let my = 0;
	let visible = true;
	let hideCue = 0;
	const say = (key: string) => {
		cue.textContent = tips[key];
		clearTimeout(hideCue);
		hideCue = window.setTimeout(() => {
			cue.textContent = "";
		}, 2300);
	};
	const pin = ScrollTrigger.create({
		trigger: root,
		pin: root,
		start: "top top",
		end: () => `+=${Math.max(innerHeight * 6, 3900)}`,
		onUpdate: (self) => {
			goal = self.progress * 6;
			wake();
		},
	});
	const seek = (index: number) => {
		game.hidden = true;
		const y =
			index >= stops.length
				? pin.end + root.clientHeight
				: pin.start + ((pin.end - pin.start) * stops[Math.max(0, index)]) / 6;
		window.scrollTo({
			top: y,
			behavior: reduce || index >= stops.length ? "instant" : "smooth",
		});
	};
	function setScene(index: number) {
		if (index === active) return;
		active = index;
		root.dataset.index = String(index);
		for (const [i, shot] of shots.entries()) {
			shot.inert = i !== active;
			nav[i].parentElement?.setAttribute("aria-current", String(i === active));
		}
		game.hidden = true;
		root.classList.remove("hc-dim");
	}
	// 各镜头的对焦点与下一幕入口对齐。双扇门独立绕左右门轴旋转。
	function compose() {
		const gates = [
			ease(1.36, 1.78, p),
			ease(2.35, 2.73, p),
			ease(3.28, 3.68, p),
			ease(4.14, 4.56, p),
			ease(5.21, 5.6, p),
		];
		if (reduce)
			for (let i = 0; i < gates.length; i++) gates[i] = Math.round(gates[i]);
		setScene(gates.filter((v) => v >= 0.5).length);
		const approach = ease(0, 1.53, p);
		const door = reduce ? 0 : ease(1.05, 1.56, p);
		root.style.setProperty("--hc-open", `${door * 104}deg`);
		root.style.setProperty(
			"--hc-light",
			String(
				reduce
					? 0
					: Math.max(
							Math.sin(gates[0] * Math.PI) * 0.69,
							Math.sin(gates[4] * Math.PI) * 0.92,
						),
			),
		);
		const zooms = [
			1 + approach * 3.4,
			1.26 - 0.26 * ease(1.46, 1.96, p) + 0.63 * ease(2.04, 2.71, p),
			1.15 - 0.15 * ease(2.6, 2.99, p) + 0.58 * ease(3, 3.7, p),
			1.16 - 0.16 * ease(3.5, 3.93, p) + 0.31 * ease(4, 4.53, p),
			1 + 2.3 * ease(4.67, 5.57, p),
			1.28 - 0.28 * ease(5.45, 6, p),
		];
		for (let i = 0; i < shots.length; i++) {
			const alpha = gates[i - 1] ?? 1;
			const shown = alpha > 0 && gates[i] !== 1;
			shots[i].style.visibility = shown ? "visible" : "hidden";
			if (!shown) continue;
			shots[i].style.opacity = String(alpha);
			sets[i].style.setProperty(
				"--hc-inverse",
				String(reduce ? 1 : 1 / zooms[i]),
			);
			sets[i].style.transform = reduce
				? "none"
				: `translate(${mx}%,${my}%) scale(${zooms[i] + 0.018})`;
		}
	}
	function renderPets(speed: number, dt: number) {
		if (!pets) return;
		const start = reduce ? 1 : ease(0.38, 3.64, elapsed);
		const run = reduce ? 0 : clamp(speed * 1.6);
		const lead = ease(0.02, 0.83, p);
		const arriving = start * (1 - lead);
		const door = ease(1.13, 1.56, p);
		const wag = reduce ? 0 : clock;
		const dog: Pose = {
			x: 0.512 - 0.066 * arriving + 0.033 * lead * (1 - door),
			y: 0.668 + 0.192 * arriving + 0.228 * lead - 0.19 * door,
			size: 0.086 + 0.217 * arriving + 0.162 * lead - 0.12 * door,
			pose:
				p > 0.06
					? run > 0.13
						? "lead"
						: "wait"
					: start < 0.98
						? "come"
						: "greet",
			pace: run,
			alpha: 1 - ease(1.36, 1.52, p),
		};
		const cat: Pose = {
			x: 0.5,
			y: 0.28,
			size: 0.06,
			pose: "sit",
			pace: 0,
			alpha: 1 - ease(0.05, 0.23, p),
		};
		if (p > 1.52) {
			const enter = ease(1.56, 2, p);
			Object.assign(dog, {
				x: 0.52 + 0.06 * enter,
				y: 0.96 - 0.135 * enter,
				size: 0.32 - 0.13 * enter,
				pose: enter < 0.73 ? "lead" : enter < 0.91 ? "wait" : "rest",
				alpha: ease(1.59, 1.79, p) * (1 - ease(2.28, 2.58, p)),
			});
			Object.assign(cat, {
				x: 0.91 - 0.467 * enter,
				y: 0.58 + 0.23 * enter,
				size: 0.112,
				pose: enter < 0.95 ? "walk" : pat > 0.1 ? "sit" : "loaf",
				alpha: ease(1.59, 1.8, p) * (1 - ease(2.28, 2.55, p)),
				lift: 0.4 * Math.sin(Math.PI * ease(1.61, 1.85, p)),
			});
		}
		if (p > 4.25) {
			const up = ease(4.39, 5.47, p);
			Object.assign(dog, {
				x: 0.47 + 0.033 * up,
				y: 0.89 - 0.42 * up,
				size: 0.265 - 0.13 * up,
				pose: run > 0.12 ? "lead" : "wait",
				alpha: ease(4.38, 4.65, p) * (1 - ease(5.13, 5.41, p)),
				lift: run * Math.abs(Math.sin(up * 23)) * 0.09,
			});
		}
		if (p > 5.42) {
			const roof = ease(5.44, 5.9, p);
			const phase = wag * 0.69;
			const sprint = !reduce && Math.abs(Math.cos(phase)) > 0.32;
			Object.assign(dog, {
				x: 0.38 + 0.12 * roof + 0.204 * Math.sin(phase),
				y: 0.865,
				size: sprint ? 0.123 : 0.14,
				pose: sprint ? "sprint" : "greet",
				flip: Math.cos(phase) < 0,
				alpha: roof,
				lift: sprint ? 0.096 * Math.abs(Math.sin(wag * 8)) : 0,
			});
			Object.assign(cat, {
				x: 0.86,
				y: 0.812,
				size: 0.073,
				pose: pat > 0 ? "loaf" : "nap",
				alpha: roof,
			});
		}
		for (const [btn, pose] of [
			[dogButton, dog],
			[catButton, cat],
		] as const) {
			btn.hidden = pose.alpha < 0.6;
			if (!btn.hidden) {
				btn.style.left = `${pose.x * 100}%`;
				btn.style.top = `${pose.y * 100}%`;
				btn.style.height = `${pose.size * 110}%`;
			}
		}
		pets.paint(dog, cat, wag, dt, pat);
	}
	function draw(now: number) {
		frame = 0;
		if (signal.aborted || !visible || document.hidden) return;
		const dt = Math.min(0.12, (now - last) / 1000);
		last = now;
		clock += dt;
		if (pets) elapsed += dt;
		pat = Math.max(0, pat - dt * 1.3);
		const before = p;
		p =
			reduce || Math.abs(p - goal) < 0.0005
				? goal
				: p + (goal - p) * (1 - Math.exp(-dt * 10));
		const speed = Math.abs(p - before) / Math.max(0.001, dt);
		if (before !== p || active === -1 || pointerDirty) compose();
		pointerDirty = false;
		renderPets(speed, dt);
		sound?.update(p, speed);
		if (
			!reduce &&
			((pets && active !== 2 && active !== 3) || sound || p !== goal)
		)
			wake();
	}
	function wake() {
		if (!frame && visible && !document.hidden)
			frame = requestAnimationFrame(draw);
	}
	const observer = new IntersectionObserver(([e]) => {
		visible = e.isIntersecting;
		if (visible) wake();
		sound?.mute(!visible || document.hidden);
	});
	observer.observe(root);
	document.addEventListener(
		"visibilitychange",
		() => {
			sound?.mute(!visible || document.hidden);
			wake();
		},
		{ signal },
	);
	root.addEventListener(
		"pointermove",
		(e) => {
			if (reduce) return;
			pointerDirty = true;
			mx = (0.5 - e.clientX / innerWidth) * 1.15;
			my = (0.5 - e.clientY / innerHeight) * 1.15;
			wake();
		},
		{ signal },
	);
	window.addEventListener(
		"resize",
		() => {
			pets?.resize();
			wake();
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
			if (action.startsWith("/")) {
				if (!event.ctrlKey && !event.metaKey)
					history.replaceState(
						{ ...history.state, homecomingStop: active },
						"",
					);
				return;
			}
			if (/^\d+$/.test(action)) return seek(Number(action));
			switch (action) {
				case "prev":
					seek(active - 1);
					break;
				case "next":
					seek(active + 1);
					break;
				case "skip":
					seek(6);
					break;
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
			wake();
		},
		{ signal },
	);
	// 仅恢复从当前历史条目离开时所处的镜头，普通访问从院门开始。
	const saved = history.state?.homecomingStop;
	if (Number.isInteger(saved) && saved > 0 && saved < stops.length) {
		const { homecomingStop: _, ...state } = history.state;
		history.replaceState(state, "");
		p = goal = stops[saved];
		const restore = () => {
			if (!signal.aborted) {
				window.scrollTo({
					top: pin.start + ((pin.end - pin.start) * stops[saved]) / 6,
					behavior: "instant",
				});
				ScrollTrigger.update();
			}
		};
		requestAnimationFrame(() => requestAnimationFrame(restore));
	}
	const original = root.cloneNode(true) as HTMLElement;
	compose();
	wake();
	void import("./homecoming-pets")
		.then(async ({ makePets }) => {
			if (signal.aborted) return;
			const next = await makePets(canvas);
			if (signal.aborted) {
				next.dispose();
				return;
			}
			pets = next;
			wake();
		})
		.catch(() => {
			canvas.hidden = true;
		});
	return () => {
		controller.abort();
		observer.disconnect();
		cancelAnimationFrame(frame);
		clearTimeout(hideCue);
		sound?.stop();
		pets?.dispose();
		pin.kill();
		root.replaceChildren(...Array.from(original.childNodes));
		root.className = "hc";
		root.removeAttribute("style");
		delete root.dataset.index;
	};
}
