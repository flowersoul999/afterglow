import type { getDayStory } from "@/utils/pixel-day";
import { createDayLeisure } from "@/utils/pixel-day-leisure";

type Story = ReturnType<typeof getDayStory>;

/** 连续房间与街道使用世界坐标，主角前进时镜头跟着平移。 */
export function createDayWorld(
	ctx: CanvasRenderingContext2D,
): (story: Story, tick: number) => void {
	const drawLeisure = createDayLeisure(ctx);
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
	const gradient = (top: string, bottom: string): void => {
		const fill = ctx.createLinearGradient(0, 0, 0, 106);
		fill.addColorStop(0, top);
		fill.addColorStop(1, bottom);
		ctx.fillStyle = fill;
		ctx.fillRect(0, 0, 360, 106);
	};
	const plant = (x: number, y: number): void => {
		rect(x + 4, y - 22, 2, 24, "#6e8d74");
		rect(x - 3, y - 18, 9, 5, "#91ae88");
		rect(x + 5, y - 25, 8, 6, "#9ab78f");
		rect(x, y, 12, 10, "#bc9a7a");
		rect(x - 1, y, 14, 3, "#d5b393");
	};
	const books = (x: number, y: number): void => {
		for (let i = 0; i < 8; i++) {
			const h = 9 + ((i * 3) % 7);
			rect(
				x + i * 5,
				y - h,
				4,
				h,
				["#9aa58a", "#c79d79", "#8ba7b6", "#d7b77d"][i % 4],
			);
			rect(x + i * 5 + 1, y - h + 3, 2, 1, "#e8dbc3");
		}
		rect(x - 3, y, 46, 3, "#9a806a");
	};
	const city = (offset: number, night: boolean, tick: number): void => {
		for (let i = -3; i < 18; i++) {
			const x = i * 27 - (offset % 27);
			const height = 15 + ((i * 13 + 100) % 25);
			rect(x, 68 - height, 21, height, night ? "#596581" : "#8ba9b3");
			for (let k = 0; k < 4; k++)
				for (let j = 0; j < 2; j++)
					rect(
						x + 4 + j * 9,
						72 - height + k * 7,
						3,
						3,
						night
							? (i + k + Math.floor(tick / 2500)) % 3
								? "#e1bd86"
								: "#8491a8"
							: "#cbdad2",
					);
		}
	};
	const window = (
		x: number,
		y: number,
		w: number,
		night: boolean,
		tick: number,
	): void => {
		rect(x - 3, y - 3, w + 6, 46, "#e6ddc6");
		ctx.save();
		ctx.beginPath();
		ctx.rect(x, y, w, 40);
		ctx.clip();
		const sky = ctx.createLinearGradient(0, y, 0, y + 40);
		sky.addColorStop(0, night ? "#535c87" : "#97c2ce");
		sky.addColorStop(1, night ? "#a38c9e" : "#ecdfb7");
		ctx.fillStyle = sky;
		ctx.fillRect(x, y, w, 40);
		ctx.save();
		ctx.translate(x, y - 25);
		city(0, night, tick);
		ctx.restore();
		if (night) {
			rect(x + w - 17, y + 4, 5, 5, "#ecd6ad");
			for (let i = 0; i < 12; i++)
				rect(
					x + 4 + ((i * 17) % Math.max(1, w - 7)),
					y + ((i * 7 + tick / 90) % 36),
					1,
					4,
					"#b6c3ce",
				);
		} else {
			rect(x + w - 23, y + 6, 10, 10, "#f5d59a");
			const bird = x + 7 + ((tick / 140) % Math.max(1, w - 20));
			rect(bird, y + 15, 2, 1, "#80999c");
			rect(bird + 3, y + 14 + (Math.floor(tick / 180) % 2), 2, 1, "#80999c");
		}
		ctx.restore();
		rect(x + w / 2, y, 2, 40, "#e6ddc6");
		rect(x, y + 24, w, 2, "#e6ddc6");
	};
	const cat = (x: number, y: number, tick: number): void => {
		rect(x, y, 15, 7, "#d4a260");
		rect(x + 10, y - 5, 8, 8, "#e2b676");
		rect(x + 10, y - 7, 2, 3, "#e2b676");
		rect(x + 16, y - 7, 2, 3, "#e2b676");
		rect(x + 14, y - 2, 1, 1, "#45505a");
		rect(x - 4, y - (Math.floor(tick / 280) % 3), 5, 3, "#d4a260");
		rect(x + 2, y + 6, 3, 3, "#bf8e54");
	};
	const floor = (camera: number, color: string): void => {
		rect(0, 83, 360, 23, color);
		for (let i = -10; i < 25; i++) {
			const x = i * 43 - (camera % 43);
			rect(x, 84, 1, 22, "#b19b85");
			rect(x + 8, 96, 12, 1, "#b19b85");
		}
	};
	const table = (x: number, dinner: boolean, eaten: number): void => {
		rect(x, 67, 49, 4, "#b49372");
		rect(x + 4, 71, 3, 17, "#95785f");
		rect(x + 41, 71, 3, 17, "#95785f");
		rect(x + 8, 64, 21, 2, "#e6debd");
		rect(
			x + 12,
			60,
			dinner ? 12 : Math.max(4, 12 - Math.round(eaten * 8)),
			4,
			dinner ? "#c89c6b" : "#d4b46e",
		);
		rect(x + 17, 59, 4, 2, dinner ? "#8ba47d" : "#ece0ae");
		rect(x + 35, 58, 6, 9, "#bc997d");
		rect(x + 35, 58, 6, 1, "#e6dbc2");
	};
	const door = (x: number, opening: number): void => {
		rect(x - 3, 19, 33, 65, "#a38a71");
		rect(x, 22, 27, 61, "#86a6a6");
		const width = Math.max(3, Math.round(27 * (1 - opening * 0.85)));
		rect(x, 22, width, 61, "#b99c7f");
		rect(x + Math.max(1, width - 5), 53, 2, 3, "#dfc38e");
		rect(x - 1, 83, 31, 2, "#8c7763");
	};
	const room = (story: Story, tick: number, home: boolean): void => {
		gradient(home ? "#a4979b" : "#ead8b9", home ? "#c8ac8a" : "#e7d6b5");
		floor(story.cameraX, home ? "#998169" : "#bfa78d");
		ctx.save();
		ctx.translate(-story.cameraX, 0);
		if (home) {
			door(
				92,
				story.action === "unlock"
					? story.phase
					: story.action === "pet"
						? 1
						: 0,
			);
			window(138, 12, 82, true, tick);
			books(242, 42);
			books(242, 62);
			rect(280, 66, 64, 21, "#8ca092");
			rect(276, 61, 12, 26, "#799182");
			rect(338, 61, 12, 26, "#799182");
			rect(311, 66, 18, 10, "#d2b58c");
			rect(351, 74, 79, 12, "#b09a82");
			rect(351, 68, 79, 11, "#c7cfb1");
			rect(350, 65, 25, 8, "#e1d9bf");
			rect(331, 30, 2, 32, "#8a7764");
			rect(320, 23, 25, 13, "#ebca8c");
			const glow = ctx.createRadialGradient(333, 34, 2, 333, 34, 58);
			glow.addColorStop(0, "rgba(255,218,144,0.25)");
			glow.addColorStop(1, "rgba(255,218,144,0)");
			ctx.fillStyle = glow;
			ctx.fillRect(275, 0, 116, 94);
			rect(269, 63, 2, 24, "#98775b");
			rect(264, 80, 13, 12, "#bd8b57");
			rect(268, 83, 4, 4, "#6c594e");
			plant(450, 74);
		} else {
			window(18, 11, 80, false, tick);
			rect(22, 75, 72, 12, "#a99076");
			rect(22, 70, 72, 10, "#b8c8af");
			rect(23, 65, 25, 9, "#e8ddc4");
			rect(110, 18, 42, 65, "#a88f76");
			rect(114, 22, 34, 56, "#c2aa8a");
			const open =
				story.action === "dress" ? Math.sin(story.phase * Math.PI) : 0;
			rect(116, 24, 29, 29, "#8c8576");
			rect(120, 30, 10, 17, "#7299a9");
			rect(133, 31, 8, 16, "#d0bc9a");
			rect(113, 22, Math.max(3, 17 - open * 14), 56, "#c6af91");
			rect(154, 30, 18, 23, "#eadfbd");
			rect(158, 34, 10, 15, "#9cb19a");
			rect(284, 31, 30, 51, "#c6cebf");
			rect(286, 34, 26, 23, "#d8dfcb");
			rect(289, 40, 2, 8, "#8a9f95");
			rect(287, 61, 25, 1, "#a5b6a8");
			door(
				337,
				story.action === "leave" ? Math.max(0, (story.worldX - 286) / 64) : 0,
			);
			books(245, 40);
			plant(177, 73);
			ctx.fillStyle = "rgba(251,226,168,0.17)";
			ctx.beginPath();
			ctx.moveTo(18, 37);
			ctx.lineTo(98, 37);
			ctx.lineTo(166, 94);
			ctx.lineTo(66, 94);
			ctx.fill();
			for (let i = 0; i < 10; i++)
				rect(25 + i * 11, 21 + ((i * 13 + tick / 140) % 58), 1, 1, "#f0e7ce");
		}
		table(231, home, story.pose === "eat" ? story.phase : 0);
		rect(211, 70, 16, 4, "#a08a71");
		rect(212, 74, 3, 14, "#92765f");
		rect(211, 52, 3, 20, "#a08a71");
		ctx.restore();
	};
	const street = (story: Story, tick: number, night: boolean): void => {
		gradient(night ? "#6d7096" : "#a1c9d0", night ? "#dfb29a" : "#e9dfba");
		city(story.worldX * 0.18, night, tick);
		rect(0, 67, 360, 10, "#a7b79d");
		rect(0, 77, 360, 29, night ? "#8c8a96" : "#9aaba8");
		ctx.save();
		ctx.translate(-story.cameraX, 0);
		for (let i = -5; i < 14; i++) {
			const x = i * 65;
			rect(x, 67, 28, 2, "#cbd1b8");
			rect(x + 5, 44, 3, 25, "#849780");
			rect(x - 4, 35, 21, 16, "#95b18a");
			rect(x + 1, 30, 13, 11, "#a7be95");
			rect(x + 34, 99, 20, 2, "#d4cbb2");
		}
		rect(260, 42, 41, 31, "#9aaeb0");
		rect(266, 45, 28, 20, "#6d858e");
		rect(257, 38, 47, 5, "#c8d6c6");
		rect(265, 47, 6, 16, "#e0d5b5");
		for (const x of [70, 210, 340]) {
			rect(x, 25, 2, 48, "#8c9292");
			rect(x - 3, 23, 12, 4, night ? "#efd494" : "#c5cebd");
		}
		ctx.restore();
	};
	const station = (story: Story, tick: number, night: boolean): void => {
		gradient(night ? "#9ca6bb" : "#c1d0c8", night ? "#b6afbc" : "#e0ddc7");
		rect(0, 78, 360, 28, "#939fa1");
		ctx.save();
		ctx.translate(-story.cameraX, 0);
		for (let i = -3; i < 10; i++) {
			rect(i * 70, 12, 3, 66, "#adbcb5");
			rect(i * 70 + 10, 27, 34, 21, "#d5d9c3");
		}
		window(22, 18, 65, night, tick);
		rect(114, 58, 16, 25, "#7f9499");
		rect(152, 58, 16, 25, "#7f9499");
		rect(118, 56, 9, 3, "#a8c9b3");
		const width = story.worldX > 114 ? 3 : 22;
		rect(130, 64, width, 3, "#d9c495");
		rect(188, 25, 84, 7, "#64867f");
		for (let i = 0; i < 8; i++) rect(194 + i * 9, 27, 4, 2, "#d9dfba");
		for (let i = 0; i < 7; i++) {
			rect(190 + i * 13, 78 - i * 4, 14, 3, "#bec7bc");
			rect(192 + i * 13, 81 - i * 4, 12, 3, "#929f9e");
		}
		ctx.restore();
	};
	const train = (story: Story, tick: number, night: boolean): void => {
		gradient(night ? "#a3acc0" : "#d0dbcf", night ? "#a79eb3" : "#b9c9bf");
		rect(0, 78, 360, 28, "#7f8e92");
		rect(0, 7, 360, 3, "#dde2d1");
		for (let i = 0; i < 4; i++) {
			const x = 13 + i * 92;
			rect(x - 3, 17, 78, 47, "#778990");
			ctx.save();
			ctx.beginPath();
			ctx.rect(x, 20, 72, 41);
			ctx.clip();
			ctx.fillStyle = night ? "#686785" : "#a6cbd0";
			ctx.fillRect(x, 20, 72, 41);
			ctx.save();
			ctx.translate(x, -7);
			city(story.worldX * 0.4 + tick / 100, night, tick);
			ctx.restore();
			ctx.restore();
			rect(x + 34, 20, 2, 41, "#bdcac2");
			rect(x - 2, 69, 76, 9, night ? "#8997b3" : "#86a7a9");
			rect(x - 2, 78, 76, 3, "#5a777e");
		}
		for (const x of [83, 263]) {
			rect(x, 12, 2, 80, "#dce2d5");
			rect(x + 7, 12, 1, 13, "#859994");
			rect(x + 4, 25, 8, 5, "#d9e0d2");
		}
		rect(148, 9, 62, 6, "#668179");
		for (let i = 0; i < 7; i++) rect(153 + i * 8, 11, 3, 2, "#cdddb0");
		// 乘客与主角颜色区分，主角由独立前景层绘制。
		for (const [x, coat] of [
			[29, "#9da88f"],
			[306, "#b69fa6"],
		] as const) {
			rect(x, 42, 10, 11, "#e4c4a7");
			rect(x - 1, 40, 12, 4, "#686168");
			rect(x - 2, 54, 15, 18, coat);
			rect(x, 72, 6, 10, "#576b78");
			rect(x + 8, 72, 6, 10, "#576b78");
		}
		rect(219, 83, 14, 13, "#b3967f");
		rect(222, 79, 8, 4, "#8b867b");
	};
	const office = (story: Story, tick: number): void => {
		gradient("#bde0cc", "#8bbfb3");
		floor(story.cameraX, "#939f9d");
		ctx.save();
		ctx.translate(-story.cameraX, 0);
		for (let i = -2; i < 7; i++) {
			const x = 17 + i * 84;
			window(x, 13, 65, false, 0);
			for (let j = 0; j < 3; j++) rect(x, 14 + j * 4, 65, 1, "#adbbb0");
		}
		rect(174, 68, 76, 4, "#d7d4bc");
		rect(179, 72, 3, 17, "#718785");
		rect(243, 72, 3, 17, "#718785");
		rect(197, 40, 30, 23, "#526c78");
		rect(200, 43, 24, 17, "#2e4b60");
		rect(210, 63, 4, 5, "#647a80");
		for (let i = 0; i < 4; i++)
			rect(
				203,
				46 + i * 3,
				8 + ((i + Math.floor(tick / 500)) % 3) * 3,
				1,
				["#accab0", "#d9bd8c", "#a0bfca", "#b5afc9"][i],
			);
		rect(178, 65, 19, 2, "#b2c5ba");
		rect(147, 65, 13, 20, "#758f8b");
		rect(153, 85, 2, 11, "#647c7b");
		rect(254, 45, 23, 23, "#839a99");
		rect(258, 50, 15, 8, "#b8c5ad");
		rect(261, 59, 7, 8, "#bd9675");
		for (let i = 0; i < 3; i++)
			rect(263 + i, 43 - ((tick / 350 + i) % 4), 1, 3, "#e5dfc6");
		door(337, story.action === "pack" ? story.phase : 0);
		books(282, 72);
		plant(113, 76);
		plant(319, 76);
		cat(223, 83, tick);
		rect(304, 20, 19, 25, "#e3d9b7");
		for (let i = 0; i < 3; i++) rect(307, 25 + i * 5, 12 - i * 3, 2, "#9cb2a3");
		ctx.restore();
	};

	return (story, tick) => {
		ctx.clearRect(0, 0, 360, 106);
		if (drawLeisure(story, tick)) return;
		switch (story.backdrop) {
			case "morning":
				room(story, tick, false);
				break;
			case "home":
				room(story, tick, true);
				break;
			case "street":
				street(story, tick, false);
				break;
			case "streetDusk":
				street(story, tick, true);
				break;
			case "station":
				station(story, tick, false);
				break;
			case "stationDusk":
				station(story, tick, true);
				break;
			case "train":
				train(story, tick, false);
				break;
			case "trainDusk":
				train(story, tick, true);
				break;
			default:
				office(story, tick);
		}
	};
}
