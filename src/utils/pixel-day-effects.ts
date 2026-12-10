import type { DayInteraction, getDayStory } from "@/utils/pixel-day";

/** 小惊喜与场景一起绘制，不创建持续运行的粒子或额外画布。 */
export function drawDayEffects(
	ctx: CanvasRenderingContext2D,
	story: ReturnType<typeof getDayStory>,
	tick: number,
	reduced: boolean,
	effect?: DayInteraction,
): void {
	const x = story.actorX * 360;
	const kind =
		effect?.kind ?? (story.pose === "guitar" && !reduced ? "notes" : undefined);
	if (!kind) return;
	const phase = reduced ? 0.55 : (effect?.phase ?? (tick / 2400) % 1);
	ctx.save();
	ctx.globalAlpha = effect && !reduced ? Math.min(1, (1 - phase) * 7) : 0.85;
	if (kind === "pets") {
		for (let i = 0; i < 3; i++) {
			const hx = x + 9 + i * 10;
			const hy = 48 - phase * 14 + (i % 2) * 6;
			ctx.fillStyle = ["#df8e9f", "#e3af71", "#cb97ba"][i];
			ctx.fillRect(hx, hy, 2, 2);
			ctx.fillRect(hx + 3, hy, 2, 2);
			ctx.fillRect(hx + 1, hy + 2, 3, 2);
			ctx.fillRect(hx + 2, hy + 4, 1, 1);
		}
	} else if (kind === "notes") {
		ctx.strokeStyle = "#b37060";
		ctx.lineWidth = 1.5;
		for (let i = 0; i < 3; i++) {
			const nx = x - 12 + i * 15 + Math.sin(phase * 5 + i) * 2;
			const ny = 37 - phase * 15 + (i % 2) * 6;
			ctx.beginPath();
			ctx.moveTo(nx, ny);
			ctx.lineTo(nx, ny - 7);
			ctx.lineTo(nx + 4, ny - 5);
			ctx.stroke();
			ctx.fillStyle = ["#b37060", "#7288b0", "#b886a4"][i];
			ctx.fillRect(nx - 3, ny - 1, 3, 2);
		}
	} else if (kind === "meteor") {
		const mx = 213 - story.cameraX + phase * 90;
		const my = 20 + phase * 29;
		ctx.strokeStyle = "#f2d598";
		ctx.lineWidth = 1;
		ctx.beginPath();
		ctx.moveTo(mx - 15, my - 5);
		ctx.lineTo(mx, my);
		ctx.stroke();
		ctx.fillStyle = "#f4dfaf";
		ctx.fillRect(mx, my, 3, 2);
	} else if (kind === "score") {
		if (phase > 0.7 || reduced) {
			const burst = reduced ? 0.4 : (phase - 0.7) / 0.3;
			for (let i = 0; i < 16; i++) {
				ctx.fillStyle = ["#e8b85e", "#db8a9e", "#77b9b1", "#a69bc7"][i % 4];
				const angle = i * 2.4;
				ctx.fillRect(
					223 - story.cameraX + Math.cos(angle) * burst * 30,
					44 + Math.sin(angle) * burst * 17 + burst * 8,
					2,
					2,
				);
			}
		}
	} else {
		ctx.strokeStyle = "#e6c485";
		ctx.lineWidth = 1;
		const sx = x + 21;
		const sy = 32 - Math.sin(phase * Math.PI) * 5;
		ctx.beginPath();
		ctx.moveTo(sx - 3, sy);
		ctx.lineTo(sx + 3, sy);
		ctx.moveTo(sx, sy - 3);
		ctx.lineTo(sx, sy + 3);
		ctx.stroke();
	}
	ctx.restore();
}
