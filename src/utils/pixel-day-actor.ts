import { dampDayValue, type getDayStory } from "@/utils/pixel-day";
import { solveDayLimb } from "@/utils/pixel-day-motion";

type Story = ReturnType<typeof getDayStory>;
type Rig = {
	bodyY: number;
	lean: number;
	roll: number;
	head: number;
	face: number;
	dressed: number;
	leftFootX: number;
	leftFootY: number;
	rightFootX: number;
	rightFootY: number;
	legUpper: number;
	legLower: number;
	leftHandX: number;
	leftHandY: number;
	rightHandX: number;
	rightHandY: number;
	bike: number;
	scooter: number;
	pole: number;
	cup: number;
	strap: number;
	laptop: number;
	garment: number;
	garmentY: number;
	bag: number;
	guitar: number;
	popcorn: number;
	basket: number;
	spoon: number;
	ball: number;
	ballX: number;
	ballY: number;
};

/** 连续关节目标、脚掌着地和轻微重心变化，动作之间不再直接跳姿势。 */
export function createDayActor(
	ctx: CanvasRenderingContext2D,
): (
	story: Story,
	tick: number,
	direction: number,
	movement: number,
	reducedMotion: boolean,
	wave?: number,
) => void {
	let rig: Rig | null = null;
	let lastTick = 0;
	let gait = 0;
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
	const line = (
		x1: number,
		y1: number,
		x2: number,
		y2: number,
		color: string,
		width = 3,
	): void => {
		ctx.strokeStyle = color;
		ctx.lineWidth = width;
		ctx.lineCap = "round";
		ctx.beginPath();
		ctx.moveTo(x1, y1);
		ctx.lineTo(x2, y2);
		ctx.stroke();
	};
	const limb = (
		x: number,
		y: number,
		handX: number,
		handY: number,
		a: number,
		b: number,
		bend: number,
		color: string,
		width: number,
		lower = color,
	): ReturnType<typeof solveDayLimb> => {
		const result = solveDayLimb({ x, y }, { x: handX, y: handY }, a, b, bend);
		line(x, y, result.joint.x, result.joint.y, color, width);
		line(
			result.joint.x,
			result.joint.y,
			result.end.x,
			result.end.y,
			lower,
			Math.max(2.5, width - 0.4),
		);
		return result;
	};
	const smooth = (value: number): number => {
		const t = Math.max(0, Math.min(1, value));
		return t * t * (3 - 2 * t);
	};
	const foot = (phase: number): { x: number; y: number } => {
		const cycle = (((phase / (Math.PI * 2)) % 1) + 1) % 1;
		if (cycle < 0.62) return { x: 6 - (cycle / 0.62) * 12, y: 0 };
		const swing = (cycle - 0.62) / 0.38;
		return { x: -6 + smooth(swing) * 12, y: -Math.sin(swing * Math.PI) * 5 };
	};

	return (story, tick, direction, movement, reducedMotion, wave = 0) => {
		const dt = Math.max(0, Math.min(100, tick - lastTick));
		lastTick = tick;
		const { pose, phase } = story;
		const walk = pose === "walk" || pose === "shop";
		const cycling = pose === "cycle";
		const scootering = pose === "scooter";
		if (!reducedMotion)
			gait +=
				(dt / (cycling || scootering ? 150 : 145)) *
				(cycling || scootering ? 1 : movement);
		const breath = Math.sin(tick / 760) * 0.45;
		const target: Rig = {
			bodyY: breath,
			lean: 0,
			roll: 0,
			head: Math.sin(tick / 1100) * 0.018,
			face: walk || cycling || scootering ? direction : 1,
			dressed:
				pose === "sleep" || ["wake", "dress"].includes(story.action) ? 0 : 1,
			leftFootX: -4,
			leftFootY: 0,
			rightFootX: 4,
			rightFootY: 0,
			legUpper:
				cycling || scootering
					? 11
					: ["eat", "work", "relax", "pet", "movie", "guitar"].includes(pose)
						? 9
						: 7,
			legLower:
				cycling || scootering
					? 11
					: ["eat", "work", "relax", "pet", "movie", "guitar"].includes(pose)
						? 10
						: 8,
			leftHandX: -8,
			leftHandY: -9,
			rightHandX: 8,
			rightHandY: -9,
			bike: 0,
			scooter: 0,
			pole: 0,
			cup: 0,
			strap: 0,
			laptop: 0,
			garment: 0,
			garmentY: -54,
			bag: 0,
			guitar: 0,
			popcorn: 0,
			basket: 0,
			spoon: 0,
			ball: 0,
			ballX: 16,
			ballY: -18,
		};
		if (walk) {
			const left = foot(gait);
			const right = foot(gait + Math.PI);
			target.bodyY =
				-Math.abs(Math.sin(gait)) * movement * 1.1 + breath * (1 - movement);
			target.lean = 0.035 * movement + Math.sin(gait) * movement * 0.025;
			target.leftFootX = -4 + left.x * movement;
			target.leftFootY = left.y * movement - target.bodyY;
			target.rightFootX = 4 + right.x * movement;
			target.rightFootY = right.y * movement - target.bodyY;
			target.leftHandX -= Math.sin(gait) * 5 * movement;
			target.rightHandX += Math.sin(gait) * 5 * movement;
			target.leftHandY -= Math.max(0, Math.sin(gait)) * 2 * movement;
			target.rightHandY -= Math.max(0, -Math.sin(gait)) * 2 * movement;
			target.head -= 0.025 * movement;
			if (pose === "shop") {
				target.basket = 1;
				target.rightHandX = 9;
				target.rightHandY = -10;
			}
		} else if (cycling) {
			target.bike = 1;
			target.bodyY = -6 + Math.sin(gait * 2) * 0.45;
			target.lean = 0.08;
			target.leftFootX = 3 + Math.cos(gait) * 6;
			target.leftFootY = 5 + Math.sin(gait) * 6;
			target.rightFootX = 3 - Math.cos(gait) * 6;
			target.rightFootY = 5 - Math.sin(gait) * 6;
			target.leftHandX = 18;
			target.leftHandY = -20;
			target.rightHandX = 21;
			target.rightHandY = -20;
		} else if (scootering) {
			// 电单车是站姿：双脚并排踩在踏板上，身体前倾握把。
			target.scooter = 1;
			target.bodyY = -3 + Math.sin(gait * 2) * 0.3;
			target.lean = 0.1;
			target.leftFootX = 1;
			target.leftFootY = 1;
			target.rightFootX = 8;
			target.rightFootY = 1;
			target.leftHandX = 17;
			target.leftHandY = -23;
			target.rightHandX = 19;
			target.rightHandY = -23;
		} else if (
			["eat", "work", "relax", "pet", "movie", "guitar"].includes(pose)
		) {
			target.leftFootX = 8;
			target.rightFootX = 16;
			if (pose === "pet") {
				target.bodyY = 10 + Math.sin(tick / 600) * 0.35;
				target.lean = 0.1;
				target.head = 0.09;
				target.leftFootY = -10;
				target.rightFootY = -10;
				target.rightHandX = 22 + Math.sin(tick / 380 + phase * 4) * 1.5;
				target.rightHandY = -24 + Math.sin(tick / 380) * 1.1;
			} else if (pose === "work") {
				target.lean = 0.045;
				target.head = 0.025;
				target.leftHandX = 12;
				target.leftHandY = -20 + Math.sin(tick / 160) * 0.5;
				target.rightHandX = 17;
				target.rightHandY = -20 - Math.sin(tick / 160) * 0.5;
			} else if (pose === "relax") {
				target.laptop = 1;
				target.lean = -0.04;
				target.head = 0.06;
				target.leftHandX = 6;
				target.leftHandY = -14;
				target.rightHandX = 15;
				target.rightHandY = -14;
			}
		}
		if (pose === "wake" || pose === "sleep") {
			const rise = pose === "wake" ? smooth(phase * 1.2) : 1 - smooth(phase);
			target.bodyY = 14 * (1 - rise) + breath;
			target.roll = (-Math.PI / 2) * (1 - rise);
			if (pose === "wake") {
				const stretch = Math.sin(
					Math.PI * Math.max(0, Math.min(1, (phase - 0.22) / 0.73)),
				);
				target.leftHandX = -12;
				target.rightHandX = 14;
				target.leftHandY -= stretch * 35;
				target.rightHandY -= stretch * 36;
			}
		} else if (pose === "dress") {
			const lift = Math.sin(smooth(phase) * Math.PI);
			target.dressed = smooth((phase - 0.45) / 0.25);
			target.leftHandX = -12;
			target.rightHandX = 12;
			target.leftHandY = -28 - lift * 22;
			target.rightHandY = -28 - lift * 22;
			target.garment = phase < 0.88 ? 1 : 0;
			target.garmentY = -54 + smooth(phase) * 28;
		} else if (pose === "coffee") {
			const sip = 0.5 + 0.5 * Math.sin(phase * Math.PI * 2 + tick / 950);
			target.cup = 1;
			target.rightHandX = 16 - sip * 13;
			target.rightHandY = -18 - sip * 12;
			target.head = -0.025 - sip * 0.045;
		} else if (pose === "eat") {
			const bite = 0.5 + 0.5 * Math.sin(tick / 1050 + phase * Math.PI * 2);
			target.spoon = 1;
			target.leftHandX = 12;
			target.leftHandY = -17;
			target.rightHandX = 17 - bite * 13;
			target.rightHandY = -17 - bite * 12;
			target.head = 0.02 - bite * 0.035;
		} else if (pose === "ride") {
			target.lean = Math.sin(tick / 650) * 0.018;
			if (story.action === "bus" || story.action === "busHome") {
				// 公交没有吊环，一只手扶着立杆，另一只手拎包。
				target.pole = 1;
				target.rightHandX = 16;
				target.rightHandY = -38;
				target.leftHandX = -11;
				target.leftHandY = -24;
			} else {
				target.strap = 1;
				target.rightHandX = 14;
				target.rightHandY = -46;
				target.leftHandX = -12;
				target.leftHandY = -20;
			}
		} else if (pose === "unlock") {
			target.rightHandX = 20;
			target.rightHandY = -23 + Math.sin(smooth(phase) * Math.PI) * 2;
			target.head = 0.03;
		}
		if (pose === "movie") {
			target.popcorn = 1;
			target.lean = -0.025;
			target.leftHandX = 0;
			target.leftHandY = -15;
			const snack = 0.5 + 0.5 * Math.sin(tick / 1300 + phase * 5);
			target.rightHandX = 6 - snack * 2;
			target.rightHandY = -16 - snack * 18;
		}
		if (pose === "guitar") {
			target.guitar = 1;
			target.lean = 0.02;
			target.head = 0.06;
			target.leftHandX = -12 + Math.sin(phase * 8) * 1.5;
			target.leftHandY = -27;
			target.rightHandX = 7;
			target.rightHandY = -16 + Math.sin(tick / 160 + phase * 8) * 2;
		}
		if (pose === "ball") {
			target.ball = 1;
			target.leftFootX = -7;
			target.rightFootX = 8;
			target.lean = 0.025;
			if (phase < 0.65) {
				const bounce = Math.abs(Math.sin(tick / 360 + phase * 16));
				target.ballX = 17;
				target.ballY = -18 + bounce * 23;
				target.rightHandX = 16;
				target.rightHandY = Math.min(-14, target.ballY - 5);
				target.leftHandX = -12;
				target.leftHandY = -18;
			} else if (phase < 0.82) {
				const lift = smooth((phase - 0.65) / 0.17);
				target.ballX = 10 - lift * 4;
				target.ballY = -29 - lift * 25;
				target.rightHandX = 10 - lift * 4;
				target.rightHandY = -24 - lift * 25;
				target.leftHandX = -3 + lift * 3;
				target.leftHandY = -24 - lift * 25;
				target.bodyY = -lift * 2;
			} else {
				const flight = (phase - 0.82) / 0.18;
				target.ballX = 6 + flight * 52;
				target.ballY = -54 - Math.sin(flight * Math.PI) * 12 + flight * 14;
				target.rightHandX = 8;
				target.rightHandY = -48;
				target.leftHandX = -4;
				target.leftHandY = -25;
			}
		}
		if (
			[
				"leave",
				"arrive",
				"pack",
				"cycle",
				"cycleHome",
				"train",
				"trainHome",
				"walkHome",
			].includes(story.action)
		)
			target.bag = 1;
		if (wave > 0) {
			target.rightHandX +=
				(17 + Math.sin(tick / 140) * 3 - target.rightHandX) * wave;
			target.rightHandY += (-45 - target.rightHandY) * wave;
		}
		if (!rig || reducedMotion) rig = { ...target };
		else
			for (const key of Object.keys(target) as (keyof Rig)[])
				rig[key] = dampDayValue(
					rig[key],
					target[key],
					dt,
					key === "face" ? 100 : 105,
				);
		const r = rig;
		const skin = "#edc5a3";
		const ink = "#354453";
		const jacket = [
			[42, 149, 158],
			[194, 91, 81],
			[106, 104, 187],
		][story.palette];
		const coat = `rgb(${Math.round(194 + (jacket[0] - 194) * r.dressed)} ${Math.round(173 + (jacket[1] - 173) * r.dressed)} ${Math.round(145 + (jacket[2] - 145) * r.dressed)})`;
		ctx.save();
		ctx.translate(story.actorX * 360, 84);
		ctx.fillStyle = "rgba(40,48,54,0.15)";
		ctx.beginPath();
		ctx.ellipse(0, 1, 12 + r.bike * 14 + r.scooter * 9, 2, 0, 0, Math.PI * 2);
		ctx.fill();
		ctx.scale(
			Math.abs(r.face) < 0.22
				? 0.22 * Math.sign(r.face || target.face)
				: r.face,
			1,
		);
		ctx.translate(0, r.bodyY);
		if (r.bike > 0.01) {
			ctx.save();
			ctx.globalAlpha = r.bike;
			for (const x of [-18, 18]) {
				ctx.strokeStyle = ink;
				ctx.lineWidth = 2;
				ctx.beginPath();
				ctx.arc(x, 6, 9, 0, Math.PI * 2);
				ctx.stroke();
				line(
					x - Math.cos(gait) * 7,
					6 - Math.sin(gait) * 7,
					x + Math.cos(gait) * 7,
					6 + Math.sin(gait) * 7,
					"#9bb6b5",
					1,
				);
			}
			for (const [x1, y1, x2, y2] of [
				[-18, 6, -6, -9],
				[-6, -9, 3, 6],
				[3, 6, -18, 6],
				[-6, -9, 14, -10],
				[14, -10, 3, 6],
				[14, -10, 18, 6],
			])
				line(x1, y1, x2, y2, "#cc9a68", 2);
			line(14, -10, 13, -20, ink, 2);
			line(13, -20, 21, -20, ink, 2);
			rect(-10, -12, 11, 3, ink);
			ctx.restore();
		}
		if (r.scooter > 0.01) {
			ctx.save();
			ctx.globalAlpha = r.scooter;
			// 共享电单车：两块小轮、一块踏板、一根立杆和一个车把。
			for (const x of [-13, 12]) {
				ctx.fillStyle = "#3f4d58";
				ctx.beginPath();
				ctx.arc(x, 6, 4.4, 0, Math.PI * 2);
				ctx.fill();
				line(
					x - Math.cos(gait) * 3.4,
					6 - Math.sin(gait) * 3.4,
					x + Math.cos(gait) * 3.4,
					6 + Math.sin(gait) * 3.4,
					"#b7c9c4",
					1,
				);
			}
			rect(-12, 4, 22, 3, "#6aa9a4");
			rect(-13, 6, 4, 2, "#4b7f7d");
			line(8, 5, 14, -21, "#4e5a63", 2.2);
			line(12, -21, 22, -22, "#3f4d58", 2);
			rect(14, -24, 9, 3, "#e6e2cf");
			rect(3, -5, 6, 3, "#d9d5c1");
			ctx.restore();
		}
		if (r.pole > 0.01) {
			ctx.save();
			ctx.globalAlpha = r.pole;
			rect(13, -74, 4, 76, "#d5bb76");
			rect(13, -74, 1, 76, "#efe0a9");
			rect(12, -46, 6, 2, "#a98c52");
			ctx.restore();
		}
		ctx.translate(0, -24);
		ctx.rotate(r.roll);
		ctx.translate(0, 24);
		ctx.rotate(r.lean);
		const leftLeg = limb(
			-4,
			-13,
			r.leftFootX,
			r.leftFootY,
			r.legUpper,
			r.legLower,
			-1,
			ink,
			4.5,
		);
		const rightLeg = limb(
			4,
			-13,
			r.rightFootX,
			r.rightFootY,
			r.legUpper,
			r.legLower,
			-1,
			"#536776",
			4.5,
		);
		rect(leftLeg.end.x - 3, leftLeg.end.y - 1, 7, 3, "#2d3b47");
		rect(rightLeg.end.x - 2, rightLeg.end.y - 1, 7, 3, "#2d3b47");
		const inverseBar = (x: number, y: number): { x: number; y: number } => ({
			x: Math.cos(r.lean) * x + Math.sin(r.lean) * y,
			y: -Math.sin(r.lean) * x + Math.cos(r.lean) * y,
		});
		const leftBar = inverseBar(13, -20);
		const rightBar = inverseBar(21, -20);
		const leftX = r.leftHandX + (leftBar.x - r.leftHandX) * r.bike;
		const leftY = r.leftHandY + (leftBar.y - r.leftHandY) * r.bike;
		const rightX =
			r.rightHandX + (rightBar.x - r.rightHandX) * r.bike * (1 - wave);
		const rightY =
			r.rightHandY + (rightBar.y - r.rightHandY) * r.bike * (1 - wave);
		// 背侧手臂先画，身体覆盖穿胸部分；所有道具使用真正可达的掌心坐标。
		const back = limb(
			-7,
			-29,
			leftX,
			leftY,
			10.5,
			10.5,
			pose === "guitar" ? -1 : 1,
			coat,
			3.4,
		);
		const front = solveDayLimb(
			{ x: 7, y: -29 },
			{ x: rightX, y: rightY },
			10.5,
			10.5,
			pose === "work" || cycling || (pose === "ball" && phase < 0.65) ? 1 : -1,
		);
		rect(-7, -32, 14, 20, coat);
		rect(-2, -31, 5, 18, "#e0e5d5");
		ctx.save();
		ctx.translate(0, -39);
		ctx.rotate(r.head);
		rect(-6, -7, 12, 13, skin);
		rect(-7, -8, 14, 5, "#39424d");
		rect(-7, -4, 4, 6, "#39424d");
		if (
			Math.floor(tick / 180) % 31 !== 0 &&
			!((pose === "wake" && phase < 0.2) || (pose === "sleep" && phase > 0.75))
		)
			rect(3, -1, 2, 2, ink);
		else rect(2, 0, 3, 1, ink);
		rect(5, 3, 2, 1, "#c99c82");
		ctx.restore();
		if (r.strap > 0.01) {
			ctx.save();
			ctx.globalAlpha = r.strap;
			line(14, -70, 14, -51, "#9aaea9", 1);
			line(10, -51, 18, -51, "#dce1d1", 2);
			line(10, -51, 14, -46, "#dce1d1", 2);
			line(18, -51, 14, -46, "#dce1d1", 2);
			rect(-15, -24, 6, 9, ink);
			rect(-14, -23, 4, 5, "#b6d0c5");
			ctx.restore();
		}
		if (r.guitar > 0.01) {
			ctx.save();
			ctx.globalAlpha = r.guitar;
			ctx.fillStyle = "#d99a58";
			ctx.beginPath();
			ctx.ellipse(5, -14, 8, 10, -0.22, 0, Math.PI * 2);
			ctx.fill();
			line(0, -21, -20, -32, "#a66b43", 4);
			line(0, -21, -20, -32, "#ebc18b", 1);
			ctx.fillStyle = "#785442";
			ctx.beginPath();
			ctx.arc(5, -15, 2.8, 0, Math.PI * 2);
			ctx.fill();
			line(-17, -30, 8, -12, "#f0d19a", 0.65);
			line(-18, -29, 7, -11, "#f0d19a", 0.65);
			rect(4, -8, 7, 2, "#8f6144");
			ctx.restore();
		}
		if (r.popcorn > 0.01) {
			ctx.save();
			ctx.globalAlpha = r.popcorn;
			rect(-3, -14, 13, 14, "#dc8d91");
			for (let i = 0; i < 3; i++) rect(-1 + i * 4, -14, 2, 14, "#f0d9b3");
			for (let i = 0; i < 7; i++)
				rect(-4 + i * 2, -17 + (i % 2), 3, 4, "#eed59b");
			ctx.restore();
		}
		if (r.laptop > 0.01) {
			ctx.save();
			ctx.globalAlpha = r.laptop;
			rect(0, -14, 22, 2, "#d7dcd1");
			rect(8, -25, 17, 12, "#647b80");
			rect(10, -23, 13, 8, "#b8d1c6");
			ctx.restore();
		}
		if (r.basket > 0.01) {
			ctx.save();
			ctx.globalAlpha = r.basket;
			const x = front.end.x;
			const y = front.end.y;
			if (story.action === "mall") {
				rect(x - 6, y + 5, 15, 12, "#d88798");
				rect(x - 4, y + 8, 11, 7, "#e4a6ae");
				line(x - 4, y + 5, x, y, "#b65d80", 1);
				line(x, y, x + 5, y + 5, "#b65d80", 1);
				rect(x - 1, y + 10, 4, 3, "#f2d8b6");
			} else {
				rect(x - 7, y + 6, 18, 10, "#75a9c1");
				rect(x - 6, y + 7, 16, 2, "#b6d1cc");
				for (let i = 0; i < 4; i++)
					rect(x - 4 + i * 4, y + 10, 1, 5, "#c4d9ce");
				line(x - 5, y + 6, x, y, "#507d9a", 1.5);
				line(x, y, x + 5, y + 6, "#507d9a", 1.5);
				rect(x - 4, y + 3, 5, 4, "#df8a6b");
				rect(x + 2, y + 2, 3, 5, "#a9bc6b");
			}
			ctx.restore();
		}
		if (r.ball > 0.01) {
			ctx.save();
			ctx.globalAlpha = r.ball;
			ctx.fillStyle = "#eaa052";
			ctx.beginPath();
			ctx.arc(r.ballX, r.ballY, 5, 0, Math.PI * 2);
			ctx.fill();
			line(r.ballX - 4, r.ballY, r.ballX + 4, r.ballY, "#a5633d", 0.8);
			line(r.ballX, r.ballY - 4, r.ballX, r.ballY + 4, "#a5633d", 0.8);
			ctx.restore();
		}
		if (r.cup > 0.01) {
			ctx.save();
			ctx.globalAlpha = r.cup;
			const x = front.end.x;
			const y = front.end.y;
			rect(x + 3, y - 6, 6, 6, "#c89162");
			rect(x + 4, y - 7, 4, 1, "#f0dfb5");
			ctx.strokeStyle = "#c89162";
			ctx.lineWidth = 1;
			ctx.beginPath();
			ctx.ellipse(x + 2, y - 3, 2, 2, 0, 0, Math.PI * 2);
			ctx.stroke();
			ctx.restore();
		}
		if (r.spoon > 0.01) {
			ctx.save();
			ctx.globalAlpha = r.spoon;
			line(
				front.end.x,
				front.end.y,
				front.end.x + 1,
				front.end.y - 6,
				"#d3d9ce",
				1,
			);
			ctx.fillStyle = "#ede2bf";
			ctx.beginPath();
			ctx.ellipse(
				front.end.x + 1,
				front.end.y - 6,
				1.2,
				1.8,
				0,
				0,
				Math.PI * 2,
			);
			ctx.fill();
			ctx.restore();
		}
		line(7, -29, front.joint.x, front.joint.y, coat, 3.4);
		line(front.joint.x, front.joint.y, front.end.x, front.end.y, coat, 3);
		const palm = (
			joint: { x: number; y: number },
			end: { x: number; y: number },
		): void => {
			ctx.save();
			ctx.translate(end.x, end.y);
			ctx.rotate(Math.atan2(end.y - joint.y, end.x - joint.x));
			ctx.fillStyle = skin;
			ctx.beginPath();
			ctx.ellipse(0, 0, 1.5, 1.25, 0, 0, Math.PI * 2);
			ctx.fill();
			ctx.restore();
		};
		palm(back.joint, back.end);
		palm(front.joint, front.end);
		if (r.popcorn > 0.5) rect(front.end.x, front.end.y - 1, 2, 2, "#eed59b");
		if (r.garment > 0.01) {
			ctx.save();
			ctx.globalAlpha = r.garment;
			rect(-10, r.garmentY, 20, 14, coat);
			rect(-14, r.garmentY + 3, 5, 7, coat);
			rect(10, r.garmentY + 3, 5, 7, coat);
			ctx.restore();
		}
		if (pose === "unlock")
			line(
				front.end.x,
				front.end.y,
				front.end.x + 6,
				front.end.y,
				"#cfb37b",
				1,
			);
		if (r.bag > 0.01) {
			ctx.save();
			ctx.globalAlpha = r.bag;
			line(-5, -32, 7, -14, "#b49a7a", 2);
			rect(-13, -23, 7, 13, "#b49a7a");
			ctx.restore();
		}
		ctx.restore();
	};
}
