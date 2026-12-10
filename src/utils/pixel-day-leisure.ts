import type { getDayStory } from "@/utils/pixel-day";

type Story = ReturnType<typeof getDayStory>;

/** 六处有各自材质、照明与色彩的日常地点。 */
export function createDayLeisure(
	ctx: CanvasRenderingContext2D,
): (story: Story, tick: number) => boolean {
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
		width = 1,
	): void => {
		ctx.strokeStyle = color;
		ctx.lineWidth = width;
		ctx.beginPath();
		ctx.moveTo(x1, y1);
		ctx.lineTo(x2, y2);
		ctx.stroke();
	};
	const ellipse = (
		x: number,
		y: number,
		rx: number,
		ry: number,
		color: string,
	): void => {
		ctx.fillStyle = color;
		ctx.beginPath();
		ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
		ctx.fill();
	};
	const wall = (top: string, bottom: string, floor: string): void => {
		const fill = ctx.createLinearGradient(0, 0, 0, 106);
		fill.addColorStop(0, top);
		fill.addColorStop(1, bottom);
		ctx.fillStyle = fill;
		ctx.fillRect(0, 0, 360, 106);
		rect(0, 83, 360, 23, floor);
	};
	const plant = (x: number): void => {
		rect(x, 61, 3, 22, "#438d7c");
		rect(x - 9, 55, 12, 7, "#65ae8b");
		rect(x + 2, 48, 13, 9, "#87c694");
		rect(x - 3, 77, 12, 13, "#d8a276");
	};
	const cinema = (tick: number): void => {
		wall("#302955", "#65497b", "#453355");
		rect(199, 12, 131, 53, "#a6b5cf");
		rect(203, 16, 123, 45, "#254c80");
		ctx.save();
		ctx.beginPath();
		ctx.rect(203, 16, 123, 45);
		ctx.clip();
		for (let i = 0; i < 19; i++)
			rect(
				206 + ((i * 29 + tick / 240) % 115),
				19 + ((i * 17) % 36),
				1,
				1,
				"#dde9d6",
			);
		ellipse(281, 35, 14, 14, "#da98a8");
		ellipse(285, 32, 11, 11, "#f3c99b");
		const ship = 222 + Math.sin(tick / 1400) * 10;
		rect(ship, 43, 28, 5, "#7fcacb");
		rect(ship + 7, 38, 13, 5, "#bddfce");
		rect(ship + 28, 44, 7, 3, "#eda07b");
		ctx.restore();
		ctx.fillStyle = "rgba(139,190,224,.09)";
		ctx.beginPath();
		ctx.moveTo(207, 19);
		ctx.lineTo(207, 61);
		ctx.lineTo(83, 93);
		ctx.lineTo(65, 83);
		ctx.fill();
		for (let i = -2; i < 9; i++) {
			const x = 23 + i * 43;
			rect(x, 50, 27, 26, "#a34f73");
			rect(x - 2, 64, 5, 20, "#793e62");
			rect(x + 24, 64, 5, 20, "#793e62");
			rect(x + 2, 74, 23, 5, "#bb6c88");
		}
		rect(24, 18, 36, 38, "#72538d");
		rect(28, 22, 28, 29, "#d28a8e");
		rect(31, 26, 22, 5, "#f1cba2");
		for (const x of [91, 181, 346]) {
			rect(x, 25, 3, 8, "#dbb69b");
			ellipse(x + 1, 30, 9, 12, "rgba(236,163,130,.1)");
		}
	};
	const court = (tick: number): void => {
		wall("#58b9de", "#c4e5b7", "#d98565");
		rect(-400, 61, 1200, 17, "#75ad90");
		for (let i = -5; i < 20; i++) {
			const x = i * 31;
			rect(x, 40, 2, 35, "#84a69d");
			line(x, 43, x + 31, 69, "#a7c3af");
			line(x, 69, x + 31, 43, "#a7c3af");
		}
		rect(-400, 78, 1200, 28, "#db8b70");
		line(-400, 99, 800, 99, "#f4ddbd", 2);
		line(169, 78, 169, 106, "#f4ddbd", 1);
		ctx.strokeStyle = "#f4ddbd";
		ctx.lineWidth = 1.5;
		ctx.beginPath();
		ctx.ellipse(167, 92, 38, 11, 0, 0, Math.PI * 2);
		ctx.stroke();
		rect(245, 28, 4, 58, "#537e89");
		rect(227, 23, 27, 23, "#f1e2c0");
		rect(232, 28, 14, 12, "#c98a71");
		rect(234, 30, 10, 8, "#f1e2c0");
		line(216, 44, 230, 44, "#cd6b4e", 2);
		line(217, 45, 220, 53, "#e8d9b9");
		line(229, 45, 226, 53, "#e8d9b9");
		line(217, 48, 229, 48, "#e8d9b9");
		for (let i = 0; i < 3; i++)
			ellipse(
				40 + i * 50,
				25 + Math.sin(tick / 1600 + i) * 2,
				18,
				3,
				"#dcedd4",
			);
		rect(293, 68, 43, 4, "#e1bd84");
		rect(297, 72, 3, 12, "#9f8b72");
		rect(328, 72, 3, 12, "#9f8b72");
	};
	const musicPark = (tick: number): void => {
		wall("#88cebf", "#e2e8ad", "#7bae7b");
		for (let i = -3; i < 8; i++) {
			const x = i * 66;
			rect(x + 18, 35, 6, 50, "#8d9470");
			rect(x, 16, 45, 23, "#4caa88");
			rect(x + 7, 8, 31, 19, "#71c094");
			rect(x - 6, 30, 55, 15, "#60b689");
		}
		for (let i = 0; i < 12; i++) {
			const x = 25 + i * 27;
			ellipse(
				x,
				19 + Math.sin(i * 0.6) * 3,
				2,
				2,
				i % 2 ? "#f5d68d" : "#eaa3a0",
			);
			line(x - 27, 18, x, 19 + Math.sin(i * 0.6) * 3, "#8fa876");
		}
		rect(141, 65, 71, 4, "#b68a63");
		rect(141, 72, 71, 4, "#d4a66d");
		rect(144, 76, 4, 16, "#927d61");
		rect(203, 76, 4, 16, "#927d61");
		rect(141, 58, 71, 4, "#c99a65");
		ellipse(278, 86, 42, 10, "#69b9bf");
		line(254, 85, 273, 85, "#b0d9c6");
		line(280, 89, 303, 89, "#a5d4c2");
		for (let i = 0; i < 17; i++) {
			const x = 8 + i * 23;
			rect(x, 91 + (i % 3) * 3, 1, 5, "#4a9c73");
			rect(
				x - 1,
				89 + (i % 3) * 3,
				3,
				3,
				["#eaa3ad", "#e5cf77", "#b7acd0"][i % 3],
			);
		}
		const leaf = 232 + Math.sin(tick / 1100) * 7;
		rect(leaf, 38 + ((tick / 180) % 31), 2, 2, "#a6ce8e");
	};
	const supermarket = (): void => {
		wall("#d4eddf", "#8dcbbb", "#c4dcd1");
		for (let i = -2; i < 7; i++) {
			const x = 24 + i * 85;
			rect(x, 17, 57, 7, "#6d95a5");
			rect(x + 3, 24, 51, 50, "#e6dcb6");
			for (let row = 0; row < 3; row++) {
				rect(x + 3, 37 + row * 13, 51, 2, "#75a99d");
				for (let col = 0; col < 7; col++) {
					rect(
						x + 6 + col * 7,
						27 + row * 13,
						5,
						10,
						["#e69b7e", "#9aba76", "#a999c4", "#e2bd6a"][(row + col) % 4],
					);
					rect(x + 7 + col * 7, 31 + row * 13, 3, 2, "#f3e7c6");
				}
			}
		}
		rect(219, 66, 76, 18, "#c39e6b");
		rect(220, 65, 75, 3, "#e1c68b");
		for (let i = 0; i < 14; i++)
			ellipse(
				224 + i * 5,
				63 - (i % 2) * 2,
				3,
				3,
				["#d76d69", "#e5a755", "#87b36e"][i % 3],
			);
		rect(297, 59, 47, 9, "#79a6a2");
		rect(300, 68, 41, 17, "#a0c4b0");
		rect(310, 44, 15, 15, "#527e91");
		rect(312, 47, 11, 8, "#b8d5c1");
		for (let i = -5; i < 15; i++) line(i * 32, 85, i * 32 - 15, 106, "#a9cbbd");
		line(-300, 96, 800, 96, "#a9cbbd");
	};
	const mall = (tick: number): void => {
		wall("#a5cce2", "#ecc2be", "#c9bbd3");
		for (let i = -2; i < 6; i++) {
			const x = 15 + i * 96;
			const color = ["#72b6c8", "#d88f9c", "#c3ae68"][((i % 3) + 3) % 3];
			rect(x, 20, 76, 55, "#e8dccb");
			rect(x + 4, 29, 68, 43, "#b9d5d4");
			rect(x, 18, 76, 10, color);
			for (let j = 0; j < 3; j++) {
				const cx = x + 12 + j * 20;
				rect(cx, 40, 12, 16, ["#e7a276", "#8e9fc8", "#93bd9e"][j]);
				rect(cx - 3, 40, 4, 8, color);
				rect(cx + 11, 40, 4, 8, color);
				rect(cx + 4, 56, 3, 8, "#aab2b0");
			}
			line(x + 36, 29, x + 36, 71, "#e8dccb", 2);
			rect(x + 7, 63, 19, 3, "#d2b58d");
		}
		for (let i = 0; i < 7; i++) {
			const x = 296 + i * 10;
			const y = 79 - i * 4;
			rect(x, y, 12, 3, "#8c99b2");
			rect(x + 1, y - 1, 10, 1, "#dce2d6");
		}
		line(292, 72, 361, 45, "#7c8fa6", 3);
		line(292, 82, 361, 55, "#7c8fa6", 2);
		plant(238);
		const glow = 0.06 + Math.sin(tick / 1400) * 0.015;
		ctx.fillStyle = `rgba(242,212,166,${glow})`;
		ctx.fillRect(-200, 13, 1000, 65);
	};
	const restaurant = (): void => {
		wall("#eab18f", "#f2d4b0", "#ba8a77");
		for (const x of [40, 127, 260, 340]) {
			rect(x, 9, 2, 15, "#94716c");
			rect(x - 8, 24, 18, 7, "#ecc67d");
			ellipse(x + 1, 37, 18, 20, "rgba(246,202,128,.14)");
		}
		rect(253, 22, 53, 34, "#d39b8d");
		rect(257, 26, 45, 26, "#82b3b5");
		rect(261, 46, 37, 3, "#e9c592");
		rect(151, 57, 12, 29, "#588f91");
		rect(177, 67, 64, 4, "#bb785e");
		rect(181, 71, 4, 20, "#9d6c5d");
		rect(234, 71, 4, 20, "#9d6c5d");
		rect(178, 65, 62, 3, "#d9b2c7");
		ellipse(196, 64, 13, 2, "#f2e2bd");
		ellipse(196, 62, 9, 2, "#dc9a64");
		rect(192, 59, 5, 3, "#8faa68");
		rect(199, 60, 3, 2, "#b46459");
		rect(220, 57, 5, 8, "#79aaa3");
		plant(278);
		rect(74, 31, 32, 23, "#f0d6ac");
		rect(78, 35, 24, 15, "#b9839b");
	};
	return (story, tick) => {
		if (
			![
				"cinema",
				"court",
				"musicPark",
				"supermarket",
				"mall",
				"restaurant",
			].includes(story.backdrop)
		)
			return false;
		ctx.save();
		// 先铺满视口，再按人物世界位置移动内部陈设。
		const colors: Record<string, [string, string, string]> = {
			cinema: ["#302955", "#65497b", "#453355"],
			court: ["#58b9de", "#c4e5b7", "#d98565"],
			musicPark: ["#88cebf", "#e2e8ad", "#7bae7b"],
			supermarket: ["#d4eddf", "#8dcbbb", "#c4dcd1"],
			mall: ["#a5cce2", "#ecc2be", "#c9bbd3"],
			restaurant: ["#eab18f", "#f2d4b0", "#ba8a77"],
		};
		wall(...colors[story.backdrop]);
		ctx.translate(-story.cameraX, 0);
		if (story.backdrop === "cinema") cinema(tick);
		else if (story.backdrop === "court") court(tick);
		else if (story.backdrop === "musicPark") musicPark(tick);
		else if (story.backdrop === "supermarket") supermarket();
		else if (story.backdrop === "mall") mall(tick);
		else restaurant();
		ctx.restore();
		return true;
	};
}
