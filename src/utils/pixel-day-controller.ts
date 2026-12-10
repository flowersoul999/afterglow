import {
	canTriggerDayEgg,
	createDaySchedule,
	type DayEggKind,
	getDayEggDuration,
	getDayEggKind,
	getDayPets,
	getDayProgressAtMinutes,
	getDayState,
	getDayStory,
} from "@/utils/pixel-day";
import { createDayAudio } from "@/utils/pixel-day-audio";
import { createDayRenderer } from "@/utils/pixel-day-renderer";
import { definePageIsland } from "@/utils/swup-lifecycle";

function mountPixelDay(root: HTMLElement): () => void {
	const canvas = root.querySelector<HTMLCanvasElement>("[data-day-canvas]");
	const slider = root.querySelector<HTMLInputElement>("[data-day-slider]");
	const stage = root.querySelector<HTMLElement>("[data-day-stage]");
	const lensTime = root.querySelector<HTMLElement>("[data-day-lens-time]");
	const soundButton = root.querySelector<HTMLButtonElement>("[data-day-sound]");
	const nowButton = root.querySelector<HTMLButtonElement>("[data-day-now]");
	const status = root.querySelector<HTMLElement>("[data-day-status]");
	if (!canvas || !slider || !stage) return () => {};
	let seed = window.crypto?.getRandomValues
		? window.crypto.getRandomValues(new Uint32Array(1))[0]
		: Math.floor(Math.random() * 4294967296);
	let schedule = createDaySchedule(seed);
	// 日程与通勤方式一起当作「这一天」的身份，避免连续进入看到同一套剧情。
	const planOf = (plan: typeof schedule): string =>
		`${plan.activities.join(",")}|${plan.commute.out}|${plan.commute.outRide}|${plan.commute.back}|${plan.commute.backRide}`;
	try {
		const last = sessionStorage.getItem("pixel-day-last-plan");
		for (let tries = 0; tries < 8 && planOf(schedule) === last; tries++) {
			seed = (seed + 1) >>> 0;
			schedule = createDaySchedule(seed);
		}
		sessionStorage.setItem("pixel-day-last-plan", planOf(schedule));
	} catch {
		/* 存储不可用时仍可播放本次日程。 */
	}
	root.dataset.daySeed = String(schedule.seed);
	root.dataset.daySchedule = schedule.activities.join(",");
	root.dataset.dayCommute = `${schedule.commute.out}/${schedule.commute.outRide}>${schedule.commute.back}/${schedule.commute.backRide}`;
	const draw = createDayRenderer(canvas, schedule);
	if (!draw) return () => {};
	const audio = createDayAudio();
	const abort = new AbortController();
	const { signal } = abort;
	const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
	const actionNames: Record<string, string> = JSON.parse(
		root.dataset.actionNames ?? "{}",
	);
	const messages: Record<string, string> = JSON.parse(
		root.dataset.dayMessages ?? "{}",
	);
	const player = () =>
		(
			window as Window & {
				__fireflyMusic?: { getState: () => { isPlaying: boolean } };
			}
		).__fireflyMusic;
	let sitePlaying = player()?.getState().isPlaying ?? false;
	let soundEnabled = false;
	let soundPending = false;
	let disposed = false;
	let following = true;
	let progress = 0;
	let visible = false;
	let frame = 0;
	let previous = 0;
	let painted = 0;
	let tick = 0;
	let lastEgg = Number.NEGATIVE_INFINITY;
	let eggTimer = 0;
	let eggSoundTimer = 0;
	let egg: { kind: DayEggKind; at: number; backdrop: string } | undefined;
	let pointer:
		| {
				id: number;
				x: number;
				y: number;
				progress: number;
				following: boolean;
				inside: boolean;
		  }
		| undefined;
	const announce = (text: string): void => {
		if (status) status.textContent = text;
	};
	const clock = (): { progress: number; time: string } => {
		const date = new Date();
		return {
			progress: getDayProgressAtMinutes(
				date.getHours() * 60 + date.getMinutes(),
			),
			time:
				String(date.getHours()).padStart(2, "0") +
				":" +
				String(date.getMinutes()).padStart(2, "0"),
		};
	};
	progress = clock().progress;
	const syncSound = (): void => {
		audio.setActive(visible && !document.hidden && !sitePlaying);
		root.dataset.dayAudio = soundEnabled
			? sitePlaying
				? "blocked"
				: "on"
			: "off";
		if (soundButton) {
			const label = soundEnabled
				? soundButton.dataset.labelOff
				: soundButton.dataset.labelOn;
			soundButton.setAttribute("aria-pressed", String(soundEnabled));
			soundButton.setAttribute("aria-label", label ?? "");
			soundButton.title =
				soundEnabled && sitePlaying ? messages.blocked : (label ?? "");
		}
	};
	const update = (): void => {
		const state = getDayState(progress);
		const story = getDayStory(progress, schedule);
		const pets = getDayPets(progress, schedule);
		if (
			egg &&
			(egg.backdrop !== story.backdrop ||
				performance.now() - egg.at >= getDayEggDuration(egg.kind))
		)
			egg = undefined;
		const interaction = egg
			? {
					kind: egg.kind,
					phase: Math.min(
						1,
						(performance.now() - egg.at) / getDayEggDuration(egg.kind),
					),
				}
			: undefined;
		const time = following ? clock().time : state.time;
		stage.style.setProperty("--day-progress", String(state.progress));
		slider.value = String(Math.round(state.progress * 1000));
		slider.setAttribute(
			"aria-valuetext",
			`${time} ${actionNames[story.action] ?? ""}`,
		);
		if (lensTime) lensTime.textContent = time;
		nowButton?.setAttribute("aria-pressed", String(following));
		root.dataset.dayFollowing = String(following);
		root.dataset.dayScene = String(state.scene);
		root.dataset.dayAction = story.action;
		root.dataset.dayPose = story.pose;
		root.dataset.dayActorX = String(story.actorX);
		root.dataset.dayPets = pets.visible ? "ragdoll,golden" : "";
		root.dataset.dayPetMood = pets.mood;
		root.dataset.dayEgg = egg?.kind ?? "";
		audio.setScene(story.action);
		const blend = draw(state.progress, tick, motion.matches, interaction);
		root.dataset.dayTransition = blend < 1 ? "blending" : "settled";
	};
	const triggerEgg = (): void => {
		const now = performance.now();
		if (egg || !canTriggerDayEgg(lastEgg, now)) return;
		const story = getDayStory(progress, schedule);
		const kind = getDayEggKind(
			story.action,
			getDayPets(progress, schedule).visible,
		);
		lastEgg = now;
		egg = { kind, at: now, backdrop: story.backdrop };
		clearTimeout(eggSoundTimer);
		if (kind === "score")
			eggSoundTimer = window.setTimeout(() => {
				if (egg?.at === now) audio.effect(kind);
			}, 1800);
		else audio.effect(kind);
		announce(messages[kind] ?? "");
		update();
		clearTimeout(eggTimer);
		eggTimer = window.setTimeout(() => {
			egg = undefined;
			if (!disposed) update();
		}, getDayEggDuration(kind));
	};
	const animate = (now: number): void => {
		frame = 0;
		if (!visible || document.hidden || motion.matches) return;
		tick += previous ? Math.min(now - previous, 100) : 0;
		previous = now;
		if (now - painted >= 1000 / 30) {
			update();
			painted = now;
		}
		frame = requestAnimationFrame(animate);
	};
	const syncActivity = (): void => {
		cancelAnimationFrame(frame);
		previous = 0;
		frame = 0;
		syncSound();
		if (!visible || document.hidden) return;
		if (following) progress = clock().progress;
		update();
		if (!motion.matches) frame = requestAnimationFrame(animate);
	};
	slider.addEventListener(
		"input",
		() => {
			following = false;
			progress = Number(slider.value) / 1000;
			update();
		},
		{ signal },
	);
	slider.addEventListener(
		"pointerdown",
		(event) => {
			if (!event.isPrimary || event.button !== 0) return;
			const box = stage.getBoundingClientRect();
			const center = box.left + box.width * (0.13 + 0.74 * progress);
			pointer = {
				id: event.pointerId,
				x: event.clientX,
				y: event.clientY,
				progress,
				following,
				inside: Math.abs(event.clientX - center) <= box.width * 0.13,
			};
		},
		{ signal },
	);
	slider.addEventListener(
		"pointerup",
		(event) => {
			const start = pointer;
			pointer = undefined;
			if (
				!start ||
				event.pointerId !== start.id ||
				!start.inside ||
				Math.hypot(event.clientX - start.x, event.clientY - start.y) > 8
			)
				return;
			progress = start.progress;
			following = start.following;
			triggerEgg();
			update();
		},
		{ signal },
	);
	slider.addEventListener(
		"pointercancel",
		() => {
			pointer = undefined;
		},
		{ signal },
	);
	slider.addEventListener(
		"keydown",
		(event) => {
			if (event.key === "Enter" || event.key === " ") {
				event.preventDefault();
				triggerEgg();
			}
		},
		{ signal },
	);
	nowButton?.addEventListener(
		"click",
		() => {
			following = true;
			progress = clock().progress;
			egg = undefined;
			announce(messages.now);
			update();
		},
		{ signal },
	);
	soundButton?.addEventListener(
		"click",
		async () => {
			if (soundPending) return;
			soundPending = true;
			const desired = !soundEnabled;
			const result = await audio.enable(desired);
			soundPending = false;
			if (disposed) return;
			soundEnabled = result;
			syncSound();
			if (desired && !result) announce(messages.unavailable);
			else if (result && sitePlaying) announce(messages.blocked);
		},
		{ signal },
	);
	window.addEventListener(
		"fm:play-state",
		(event) => {
			sitePlaying = Boolean(
				(event as CustomEvent<{ isPlaying: boolean }>).detail?.isPlaying,
			);
			syncSound();
		},
		{ signal },
	);
	window.addEventListener(
		"fm:init",
		() => {
			sitePlaying = player()?.getState().isPlaying ?? false;
			syncSound();
		},
		{ signal },
	);
	motion.addEventListener("change", syncActivity, { signal });
	document.addEventListener("visibilitychange", syncActivity, { signal });
	const observer = new IntersectionObserver(([entry]) => {
		visible = entry.isIntersecting;
		syncActivity();
	});
	observer.observe(root);
	const resize = new ResizeObserver(() => {
		stage.style.setProperty("--day-lens-px", `${stage.clientWidth * 0.26}px`);
		update();
	});
	resize.observe(stage);
	const clockTimer = window.setInterval(() => {
		if (following && visible && !document.hidden) {
			progress = clock().progress;
			update();
		}
	}, 15000);
	slider.disabled = false;
	if (soundButton) soundButton.disabled = false;
	if (nowButton) nowButton.disabled = false;
	root.querySelector("[data-day-fallback]")?.setAttribute("hidden", "");
	root.dataset.enhanced = "true";
	syncSound();
	update();
	return () => {
		disposed = true;
		abort.abort();
		cancelAnimationFrame(frame);
		clearInterval(clockTimer);
		clearTimeout(eggTimer);
		clearTimeout(eggSoundTimer);
		observer.disconnect();
		resize.disconnect();
		audio.dispose();
		delete root.dataset.enhanced;
	};
}

export function registerPixelDay(): void {
	let cleanups: (() => void)[] = [];
	definePageIsland({
		name: "page:pixel-day",
		match: () => document.querySelector("[data-pixel-day]") !== null,
		mount: () => {
			cleanups = Array.from(
				document.querySelectorAll<HTMLElement>("[data-pixel-day]"),
				mountPixelDay,
			);
		},
		unmount: () => {
			for (const cleanup of cleanups) cleanup();
			cleanups = [];
		},
	});
}
