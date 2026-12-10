import {
	type DayInteraction,
	type DaySchedule,
	getDayStory,
	getSceneTransition,
} from "@/utils/pixel-day";
import { createDayActor } from "@/utils/pixel-day-actor";
import { drawDayEffects } from "@/utils/pixel-day-effects";
import { createDayPets } from "@/utils/pixel-day-pets";
import { createDayWorld } from "@/utils/pixel-day-world";

const W = 360;
const H = 106;

/** 背景连续叠化，主角只画一次，并始终位于玻璃镜头中心。 */
export function createDayRenderer(
	canvas: HTMLCanvasElement,
	schedule?: DaySchedule,
):
	| ((
			progress: number,
			tick: number,
			reducedMotion?: boolean,
			interaction?: DayInteraction,
	  ) => number)
	| null {
	const output = canvas.getContext("2d");
	const buffer = document.createElement("canvas");
	const mixed = document.createElement("canvas");
	const snapshot = document.createElement("canvas");
	for (const layer of [buffer, mixed, snapshot]) {
		layer.width = W;
		layer.height = H;
	}
	const ctx = buffer.getContext("2d");
	const mix = mixed.getContext("2d");
	const capture = snapshot.getContext("2d");
	if (!output || !ctx || !mix || !capture) return null;
	const drawWorld = createDayWorld(ctx);
	const drawActor = createDayActor(ctx);
	const drawPets = createDayPets(ctx, schedule);
	output.imageSmoothingEnabled = false;
	let lastBackdrop = "";
	let changedAt = 0;
	let previousProgress = 0;
	let movedAt = -1000;
	let direction = 1;
	return (
		progress,
		tick,
		reducedMotion = false,
		interaction: DayInteraction | undefined = undefined,
	) => {
		const story = getDayStory(progress, schedule);
		if (Math.abs(progress - previousProgress) > 0.00001) {
			direction = progress > previousProgress ? 1 : -1;
			movedAt = tick;
			previousProgress = progress;
		}
		if (story.backdrop !== lastBackdrop) {
			capture.clearRect(0, 0, W, H);
			capture.drawImage(mixed, 0, 0);
			changedAt = lastBackdrop ? tick : tick - 520;
			lastBackdrop = story.backdrop;
		}
		drawWorld(story, tick);
		if (reducedMotion) changedAt = tick - 520;
		const blend = reducedMotion ? 1 : getSceneTransition(tick - changedAt);
		mix.clearRect(0, 0, W, H);
		if (blend < 1) {
			mix.drawImage(snapshot, 0, 0);
			mix.globalAlpha = blend;
			mix.drawImage(buffer, Math.round(direction * (1 - blend) * 6), 0);
			mix.globalAlpha = 1;
		} else mix.drawImage(buffer, 0, 0);
		ctx.clearRect(0, 0, W, H);
		ctx.drawImage(mixed, 0, 0);
		const movement = reducedMotion
			? 0
			: Math.exp(-Math.max(0, tick - movedAt) / 320);
		const actorStory =
			interaction?.kind === "score"
				? {
						...story,
						phase: 0.65 + Math.min(1, interaction.phase / 0.7) * 0.35,
						pose: "ball",
					}
				: story;
		drawActor(
			actorStory,
			tick,
			direction,
			movement,
			reducedMotion,
			interaction?.kind === "wave"
				? reducedMotion
					? 1
					: Math.sin(interaction.phase * Math.PI)
				: 0,
		);
		drawPets(
			story,
			progress,
			tick,
			reducedMotion,
			interaction?.kind === "pets",
		);
		drawDayEffects(ctx, story, tick, reducedMotion, interaction);
		output.clearRect(0, 0, canvas.width, canvas.height);
		output.save();
		output.scale(canvas.width / W, canvas.height / H);
		output.filter = "saturate(0.95) brightness(0.98)";
		output.drawImage(buffer, 0, 0);
		output.filter = "saturate(1.12) contrast(1.02)";
		const x = story.actorX * W;
		output.beginPath();
		output.arc(x, H / 2, W * 0.13 - 1, 0, Math.PI * 2);
		output.clip();
		output.translate(x, H / 2);
		output.scale(1.16, 1.16);
		output.drawImage(buffer, -x, -H / 2);
		output.restore();
		return blend;
	};
}
