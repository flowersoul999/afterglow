import {
	type DaySchedule,
	dampDayValue,
	getDayPets,
	type getDayStory,
} from "@/utils/pixel-day";

type Story = ReturnType<typeof getDayStory>;

/** 天心：蓝眼重点色长毛布偶；开心：体型更大的长毛金毛。 */
export function createDayPets(
	ctx: CanvasRenderingContext2D,
	schedule?: DaySchedule,
): (
	story: Story,
	progress: number,
	tick: number,
	reducedMotion: boolean,
	interacting?: boolean,
) => void {
	let catX = 82;
	let dogX = 110;
	let lastTick = 0;
	let family = "";
	let alpha = 1;
	let joy = 0;
	let sleep = 0;
	let catFacing = -1;
	let dogFacing = -1;
	const rect = (
		x: number,
		y: number,
		w: number,
		h: number,
		color: string,
	): void => {
		ctx.fillStyle = color;
		ctx.fillRect(Math.round(x), Math.round(y), w, h);
	};
	const stroke = (points: number[], color: string, width: number): void => {
		ctx.strokeStyle = color;
		ctx.lineWidth = width;
		ctx.lineCap = "round";
		ctx.lineJoin = "round";
		ctx.beginPath();
		ctx.moveTo(points[0], points[1]);
		for (let i = 2; i < points.length; i += 2)
			ctx.lineTo(points[i], points[i + 1]);
		ctx.stroke();
	};
	const shadow = (x: number, width: number): void => {
		ctx.fillStyle = "rgba(56,48,43,0.12)";
		ctx.beginPath();
		ctx.ellipse(x, 92, width, 2, 0, 0, Math.PI * 2);
		ctx.fill();
	};
	const ragdoll = (
		x: number,
		tick: number,
		face: number,
		moving: number,
	): void => {
		shadow(x, 14);
		ctx.save();
		ctx.translate(x, 89);
		ctx.scale(face, 1);
		ctx.translate(
			0,
			Math.sin(tick / 650) * 0.35 -
				Math.abs(Math.sin(tick / 160)) * moving * 0.7,
		);
		const sway = Math.sin(tick / 820) * 2;
		stroke([-9, -8, -17, -12, -21, -18 + sway], "#b7b0b3", 6);
		stroke([-10, -9, -18, -13, -21, -18 + sway], "#ddd6cf", 2);
		rect(-11, -12 + sleep * 3, 22, 9, "#dedbd0");
		rect(-9, -14 + sleep * 3, 19, 10, "#f0ecdf");
		for (let i = 0; i < 5; i++) rect(-10 + i * 4, -5, 3, 3, "#e8e3d7");
		const step = Math.sin(tick / 145) * moving * 2;
		rect(-7, -3 - Math.max(0, step), 4, 5, "#f4efe3");
		rect(5, -3 - Math.max(0, -step), 4, 5, "#f4efe3");
		ctx.save();
		ctx.translate(8, -13 + sleep * 6 - joy * 2);
		ctx.rotate(Math.sin(tick / 900) * 0.025 + joy * 0.025);
		rect(-5, -7, 11, 11, "#a39ba0");
		rect(-6, -5, 13, 7, "#b8afb1");
		rect(-5, -10, 3, 5, "#8d8995");
		rect(3, -10, 3, 5, "#8d8995");
		rect(-4, -8, 1, 2, "#c5aeb1");
		rect(4, -8, 1, 2, "#c5aeb1");
		rect(-1, -7, 3, 8, "#f1ece0");
		rect(-3, -1, 7, 4, "#eee8dd");
		if (sleep > 0.55 || joy > 0.6 || Math.floor(tick / 170) % 33 === 1) {
			rect(-4, -3, 2, 1, "#696a78");
			rect(3, -3, 2, 1, "#696a78");
		} else {
			rect(-4, -4, 2, 2, "#78b6d5");
			rect(3, -4, 2, 2, "#78b6d5");
			rect(-3, -4, 1, 1, "#47556b");
			rect(4, -4, 1, 1, "#47556b");
		}
		rect(0, 0, 2, 1, "#bc9da5");
		rect(-7, 0, 3, 1, "#eae4db");
		rect(5, 0, 3, 1, "#eae4db");
		ctx.restore();
		rect(3, -6, 11, 2, "#b9a7bc");
		rect(7, -4, 2, 2, "#e2ccd4");
		ctx.restore();
	};
	const golden = (
		x: number,
		tick: number,
		face: number,
		moving: number,
	): void => {
		shadow(x, 23);
		ctx.save();
		ctx.translate(x, 91);
		ctx.scale(face, 1);
		ctx.translate(
			0,
			-Math.abs(Math.sin(tick / 175)) * moving * 0.9 +
				Math.sin(tick / 720) * 0.45,
		);
		const wag =
			Math.sin(tick / (joy > 0.4 ? 95 : 210)) *
			(4 + joy * 5) *
			(1 - sleep * 0.85);
		stroke([-13, -14, -22, -21, -28, -27 + wag], "#d6aa67", 7);
		stroke([-17, -17, -24, -23, -28, -27 + wag], "#ecd098", 2);
		rect(-16, -19 + sleep * 6, 32, 14, "#d8ac69");
		rect(-13, -21 + sleep * 6, 26, 12, "#e5c087");
		for (let i = 0; i < 7; i++)
			rect(-15 + i * 4, -7 + sleep * 2, 3, 4, "#e9c990");
		const stride = Math.sin(tick / 160) * moving * 3;
		rect(-12, -7 - Math.max(0, stride), 5, 8, "#c89a5c");
		rect(-9, -2, 7, 3, "#e5bd83");
		rect(9, -8 - Math.max(0, -stride), 5, 9, "#d4a465");
		rect(9, -2, 7, 3, "#efce94");
		ctx.save();
		ctx.translate(14, -21 + sleep * 8 - joy * 1.5);
		ctx.rotate(Math.sin(tick / 520) * 0.025 + joy * 0.025);
		rect(-7, -11, 16, 16, "#e5bc7d");
		rect(-5, -13, 13, 8, "#e9c58b");
		rect(-8, -9 + Math.sin(tick / 260) * 0.6, 4, 14, "#bc8a4d");
		rect(7, -8, 3, 12, "#c89b5c");
		rect(-5, 1, 11, 12, "#efd3a0");
		rect(-3, 6, 7, 8, "#f1d8aa");
		rect(5, -4, 10, 7, "#f0d1a0");
		rect(13, -4, 3, 3, "#665647");
		if (sleep > 0.55 || joy > 0.75) stroke([0, -6, 3, -5, 5, -6], "#735b43", 1);
		else rect(3, -7, 2, 2, "#5c5147");
		stroke([7, 2, 10, 3, 13, 2], "#9c734d", 1);
		if (joy > 0.3 && sleep < 0.5) rect(9, 3, 3, 3, "#dca49c");
		ctx.restore();
		rect(10, -16, 10, 3, "#7faaa3");
		rect(13, -12, 3, 3, "#dec694");
		ctx.restore();
	};

	return (story, progress, tick, reducedMotion, interacting = false) => {
		const original = getDayPets(progress, schedule);
		const pets = interacting
			? {
					...original,
					mood: "cuddle",
					affection: 1,
					catX: story.worldX + 8,
					dogX: story.worldX + 37,
				}
			: original;
		const dt = Math.max(0, Math.min(100, tick - lastTick));
		lastTick = tick;
		if (!pets.visible) {
			family = "";
			return;
		}
		if (family !== story.backdrop) {
			catX = pets.catX;
			dogX = pets.dogX;
			alpha = story.backdrop === "morning" ? pets.opacity : 0;
			family = story.backdrop;
		}
		const previousCat = catX;
		const previousDog = dogX;
		catX = reducedMotion ? pets.catX : dampDayValue(catX, pets.catX, dt, 220);
		dogX = reducedMotion ? pets.dogX : dampDayValue(dogX, pets.dogX, dt, 110);
		alpha = reducedMotion
			? pets.opacity
			: dampDayValue(alpha, pets.opacity, dt, 120);
		const desiredJoy = pets.mood === "greet" ? 0.65 : pets.affection;
		joy = reducedMotion ? desiredJoy : dampDayValue(joy, desiredJoy, dt, 180);
		sleep = reducedMotion
			? pets.mood === "sleep"
				? 1
				: 0
			: dampDayValue(sleep, pets.mood === "sleep" ? 1 : 0, dt, 240);
		const catMove = reducedMotion
			? 0
			: Math.min(1, Math.abs(catX - previousCat) * 2);
		const dogMove = reducedMotion
			? 0
			: Math.min(1, Math.abs(dogX - previousDog) * 2);
		const catFace =
			pets.mood === "cuddle"
				? 1
				: Math.abs(catX - previousCat) > 0.1
					? Math.sign(catX - previousCat)
					: story.worldX > catX
						? 1
						: -1;
		const dogFace =
			pets.mood === "cuddle"
				? -1
				: Math.abs(dogX - previousDog) > 0.1
					? Math.sign(dogX - previousDog)
					: story.worldX > dogX
						? 1
						: -1;
		catFacing = reducedMotion
			? catFace
			: dampDayValue(catFacing, catFace, dt, 100);
		dogFacing = reducedMotion
			? dogFace
			: dampDayValue(dogFacing, dogFace, dt, 100);
		const facing = (value: number, target: number): number =>
			Math.abs(value) < 0.22 ? 0.22 * Math.sign(value || target) : value;
		ctx.save();
		ctx.globalAlpha = alpha;
		golden(dogX - story.cameraX, tick, facing(dogFacing, dogFace), dogMove);
		ragdoll(catX - story.cameraX, tick, facing(catFacing, catFace), catMove);
		if (joy > 0.5) {
			const x = story.actorX * 360 + 20;
			const y = 59 - Math.sin(tick / 470) * 2;
			rect(x, y, 2, 2, "#d5a0ad");
			rect(x + 3, y, 2, 2, "#d5a0ad");
			rect(x + 1, y + 2, 3, 2, "#d5a0ad");
			rect(x + 2, y + 4, 1, 1, "#d5a0ad");
		}
		ctx.restore();
	};
}
