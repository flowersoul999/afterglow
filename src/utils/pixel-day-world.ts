import type { getDayStory } from "@/utils/pixel-day";
import { createDayLeisure } from "@/utils/pixel-day-leisure";

type Story = ReturnType<typeof getDayStory>;

/** 三套配饰色，跟主角外套呼应，免得每天的街景都是同一副灰调。 */
const ACCENTS = ["#5da79c", "#c2705f", "#6f6dbb"] as const;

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
	const ring = (x: number, y: number, r: number, color: string): void => {
		ctx.strokeStyle = color;
		ctx.lineWidth = 1;
		ctx.beginPath();
		ctx.arc(x, y, r, 0, Math.PI * 2);
		ctx.stroke();
	};
	const glow = (x: number, y: number, radius: number, color: string): void => {
		const light = ctx.createRadialGradient(x, y, 1, x, y, radius);
		light.addColorStop(0, color);
		light.addColorStop(1, "rgba(255,214,150,0)");
		ctx.fillStyle = light;
		ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
	};
	const gradient = (top: string, bottom: string): void => {
		const fill = ctx.createLinearGradient(0, 0, 0, 106);
		fill.addColorStop(0, top);
		fill.addColorStop(1, bottom);
		ctx.fillStyle = fill;
		ctx.fillRect(0, 0, 360, 106);
	};
	const cloud = (x: number, y: number, scale: number, color: string): void => {
		rect(x, y + 3 * scale, 26 * scale, 4 * scale, color);
		rect(x + 5 * scale, y, 12 * scale, 4 * scale, color);
		rect(x + 15 * scale, y + 1 * scale, 9 * scale, 3 * scale, color);
	};
	const plant = (x: number, y: number, tint = "#91ae88"): void => {
		rect(x + 4, y - 22, 2, 24, "#6e8d74");
		rect(x - 3, y - 18, 9, 5, tint);
		rect(x + 5, y - 25, 8, 6, tint);
		rect(x + 1, y - 29, 4, 5, "#a8c49b");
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
		rect(x - 5, y + 3, 50, 2, "#7f6957");
	};
	/** 墙上的像素挂画：木框 + 色块天空 + 太阳 + 地平线。 */
	const poster = (
		x: number,
		y: number,
		w: number,
		h: number,
		accent: string,
		night: boolean,
	): void => {
		rect(x, y, w, h, night ? "#75706a" : "#b59578");
		rect(x + 2, y + 2, w - 4, h - 4, night ? "#4f5872" : "#dde8e2");
		rect(x + 2, y + 2, w - 4, 3, night ? "#5d6684" : "#c7dbdc");
		rect(x + w - 7, y + 5, 3, 3, "#f0dfae");
		rect(x + 2, y + h - 8, w - 4, 4, accent);
		rect(
			x + 2,
			y + h - 10,
			Math.round((w - 4) * 0.55),
			2,
			night ? "#6f7a86" : "#a9bfa8",
		);
		rect(x + 3, y + h - 4, Math.max(3, w * 0.3), 1, "#f0e6c8");
	};
	/** 天花板灯带：亮条 + 一层暖光。 */
	const ceilingLight = (x: number, w: number, night: boolean): void => {
		rect(x, 1, w, 3, night ? "#e8e3c8" : "#f4f0dc");
		glow(
			x + w / 2,
			3,
			26,
			night ? "rgba(255,226,170,0.16)" : "rgba(255,246,214,0.2)",
		);
	};
	/** 吊环：一根带子 + 一个环。 */
	const strap = (x: number, y: number, color: string): void => {
		rect(x, y, 1, 12, color);
		ring(x + 0.5, y + 15, 3.2, color);
	};
	const clockFace = (x: number, y: number, tick: number): void => {
		ellipse(x, y, 7, 7, "#efe7cf");
		ring(x, y, 7, "#8a7b6a");
		const hour = (tick / 60000) % 12;
		const minute = (tick / 6000) % 60;
		line(
			x,
			y,
			x + Math.cos(hour * 0.5236 - 1.57) * 3.4,
			y + Math.sin(hour * 0.5236 - 1.57) * 3.4,
			"#4a5560",
		);
		line(
			x,
			y,
			x + Math.cos(minute * 0.1047 - 1.57) * 5,
			y + Math.sin(minute * 0.1047 - 1.57) * 5,
			"#4a5560",
		);
	};
	const tree = (x: number, y: number, night: boolean, scale = 1): void => {
		const s = scale;
		rect(x + 12 * s, y - 24 * s, 4 * s, 26 * s, night ? "#6d6b6a" : "#8b7f6a");
		line(
			x + 13 * s,
			y - 18 * s,
			x + 6 * s,
			y - 30 * s,
			night ? "#6d6b6a" : "#8b7f6a",
			2,
		);
		const leaf = night ? ["#3f6a5c", "#487a68"] : ["#5f9e7a", "#74b28b"];
		rect(x + 2 * s, y - 38 * s, 22 * s, 13 * s, leaf[0]);
		rect(x + 6 * s, y - 46 * s, 14 * s, 11 * s, leaf[1]);
		rect(x - 3 * s, y - 28 * s, 30 * s, 10 * s, leaf[0]);
		rect(x + 5 * s, y - 50 * s, 6 * s, 6 * s, leaf[1]);
	};
	const bench = (x: number, y: number, night: boolean): void => {
		rect(x, y - 10, 40, 3, night ? "#8d7f74" : "#b08d68");
		rect(x, y - 7, 40, 3, night ? "#7c6f66" : "#c49b74");
		rect(x + 2, y - 4, 3, 12, night ? "#5d5750" : "#7c6a58");
		rect(x + 35, y - 4, 3, 12, night ? "#5d5750" : "#7c6a58");
		rect(x, y - 20, 40, 2, night ? "#8d7f74" : "#b08d68");
		rect(x + 2, y - 18, 2, 8, night ? "#5d5750" : "#7c6a58");
		rect(x + 36, y - 18, 2, 8, night ? "#5d5750" : "#7c6a58");
	};
	const bin = (x: number, y: number, night: boolean): void => {
		rect(x, y - 16, 12, 16, night ? "#6d7d7c" : "#8aa39c");
		rect(x, y - 18, 14, 3, night ? "#576664" : "#6f8a83");
		rect(x + 2, y - 12, 8, 1, night ? "#8d9c98" : "#b6c9be");
		rect(x + 2, y - 8, 3, 4, night ? "#a5b3ad" : "#e6e0c6");
	};
	const vending = (x: number, y: number, night: boolean): void => {
		rect(x, y - 40, 30, 40, night ? "#7e8c9b" : "#9fb2b7");
		rect(x + 2, y - 38, 26, 30, night ? "#cfe0dd" : "#e9f2e4");
		for (let row = 0; row < 3; row++)
			for (let col = 0; col < 4; col++)
				rect(
					x + 5 + col * 6,
					y - 35 + row * 9,
					4,
					7,
					["#d9705f", "#7ba6cf", "#c7b673", "#88b184"][(row + col) % 4],
				);
		rect(x + 20, y - 8, 7, 3, "#5b6b6d");
		rect(x + 4, y - 8, 5, 4, "#4d5b5e");
		if (night) glow(x + 15, y - 24, 30, "rgba(240,238,200,0.2)");
	};
	const awning = (
		x: number,
		y: number,
		w: number,
		accent: string,
		night: boolean,
	): void => {
		rect(x, y, w, 4, accent);
		for (let i = 0; i < Math.floor(w / 6); i++)
			rect(x + i * 6, y + 4, 3, 3, i % 2 ? "#f2ecd6" : accent);
		rect(x + 2, y - 9, w - 4, 9, night ? "#5d6a74" : "#f0e6c6");
		rect(x + 5, y - 7, Math.max(6, w * 0.28), 3, accent);
		rect(x + 5, y - 3, Math.max(4, w * 0.5), 1, "#8f8b7b");
	};
	/** 街边的车：远景里只留轮廓和灯。 */
	const car = (x: number, y: number, night: boolean, color: string): void => {
		rect(x, y, 30, 8, color);
		rect(x + 7, y - 5, 17, 7, color);
		rect(x + 9, y - 3, 6, 4, night ? "#7d8c9b" : "#d3e3de");
		rect(x + 17, y - 3, 5, 4, night ? "#7d8c9b" : "#d3e3de");
		rect(x + 3, y + 8, 5, 3, "#3f4a52");
		rect(x + 22, y + 8, 5, 3, "#3f4a52");
		rect(x + 28, y + 2, 2, 2, night ? "#ffd894" : "#f0e2bb");
		rect(x, y + 2, 2, 2, "#c96a64");
	};
	/** 远景里的行人，只有头、身体和两条腿。 */
	const walker = (x: number, y: number, coat: string, step: number): void => {
		rect(x, y - 32, 9, 9, "#e0bfa2");
		rect(x - 1, y - 34, 11, 4, "#5b5359");
		rect(x - 2, y - 23, 13, 15, coat);
		rect(x + 1, y - 8, 4, 8 + step, "#5a6b78");
		rect(x + 8, y - 8, 4, 8 - step, "#5a6b78");
	};
	const city = (offset: number, night: boolean, tick: number): void => {
		for (let i = -3; i < 18; i++) {
			const x = i * 27 - (offset % 27);
			const seed = (i * 13 + 100) % 25;
			const height = 15 + seed;
			const width = 18 + (seed % 4) * 2;
			const tone = night
				? ["#4d5872", "#596581", "#65718d"][seed % 3]
				: ["#8ba9b3", "#93b2b8", "#829fa9"][seed % 3];
			rect(x, 68 - height, width, height, tone);
			// 楼顶的水箱或天线，让天际线不是一排平头。
			if (seed % 4 === 0)
				rect(x + 4, 68 - height - 5, 7, 5, night ? "#454f67" : "#7d99a4");
			else if (seed % 4 === 1)
				rect(
					x + width - 6,
					68 - height - 7,
					1,
					7,
					night ? "#454f67" : "#7d99a4",
				);
			for (let k = 0; k < 4; k++)
				for (let j = 0; j < 2; j++) {
					const lit = (i + k + Math.floor(tick / 2500)) % 3 === 0;
					rect(
						x + 4 + j * 9,
						72 - height + k * 7,
						3,
						3,
						night
							? lit
								? "#e1bd86"
								: "#7f8ba3"
							: seed % 3 === 0
								? "#b7cbd0"
								: "#cbdad2",
					);
				}
		}
	};
	/** 窗外的城市、反光与窗台，室内窗和车窗共用。 */
	const windowView = (
		x: number,
		y: number,
		w: number,
		h: number,
		night: boolean,
		tick: number,
		offset: number,
	): void => {
		ctx.save();
		ctx.beginPath();
		ctx.rect(x, y, w, h);
		ctx.clip();
		const sky = ctx.createLinearGradient(0, y, 0, y + h);
		sky.addColorStop(0, night ? "#535c87" : "#97c2ce");
		sky.addColorStop(1, night ? "#a38c9e" : "#ecdfb7");
		ctx.fillStyle = sky;
		ctx.fillRect(x, y, w, h);
		ctx.save();
		ctx.translate(x, y - 68 + h);
		city(offset, night, tick);
		ctx.restore();
		if (night) {
			rect(x + w - 17, y + 4, 5, 5, "#ecd6ad");
			for (let i = 0; i < 12; i++)
				rect(
					x + 4 + ((i * 17) % Math.max(1, w - 7)),
					y + ((i * 7 + tick / 90) % Math.max(1, h - 4)),
					1,
					3,
					"#b6c3ce",
				);
		} else {
			rect(x + w - 23, y + 6, 10, 10, "#f5d59a");
			const bird = x + 7 + ((tick / 140) % Math.max(1, w - 20));
			rect(bird, y + 15, 2, 1, "#80999c");
			rect(bird + 3, y + 14 + (Math.floor(tick / 180) % 2), 2, 1, "#80999c");
		}
		ctx.fillStyle = "rgba(255,255,255,0.08)";
		ctx.beginPath();
		ctx.moveTo(x + w * 0.12, y + h);
		ctx.lineTo(x + w * 0.42, y);
		ctx.lineTo(x + w * 0.58, y);
		ctx.lineTo(x + w * 0.3, y + h);
		ctx.fill();
		ctx.restore();
	};
	const window = (
		x: number,
		y: number,
		w: number,
		night: boolean,
		tick: number,
	): void => {
		rect(x - 3, y - 3, w + 6, 46, "#e6ddc6");
		windowView(x, y, w, 40, night, tick, 0);
		if (!night) {
			// 窗台小盆栽与窗帘
			rect(x - 5, y - 4, 6, 44, "#cfc0a2");
			rect(x + w - 1, y - 4, 6, 44, "#cfc0a2");
		}
		rect(x + w / 2, y, 2, 40, "#e6ddc6");
		rect(x, y + 24, w, 2, "#e6ddc6");
		rect(x - 4, y + 40, w + 8, 2, "#d8cbae");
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
		// 桌上零碎：筷子筒、盐罐、桌旗
		rect(x + 4, 60, 3, 7, "#8c9a8c");
		rect(x + 5, 57, 1, 4, "#d9cba4");
		rect(x + 6, 57, 1, 4, "#d9cba4");
		rect(x + 28, 62, 4, 5, "#e4d7bb");
	};
	const door = (x: number, opening: number): void => {
		rect(x - 3, 19, 33, 65, "#a38a71");
		rect(x, 22, 27, 61, "#86a6a6");
		const width = Math.max(3, Math.round(27 * (1 - opening * 0.85)));
		rect(x, 22, width, 61, "#b99c7f");
		rect(x + Math.max(1, width - 5), 53, 2, 3, "#dfc38e");
		rect(x + 6, 28, 5, 5, "#9ab0aa");
		rect(x - 1, 83, 31, 2, "#8c7763");
	};
	/** 房间墙面：壁纸条纹、挂画、搁板与吊灯铺满整段世界坐标，免得镜头一移就剩一面白墙。 */
	const roomWall = (accent: string, home: boolean): void => {
		rect(-400, 79, 1200, 4, home ? "#7f6c5e" : "#a48f77");
		for (let i = -12; i < 26; i++)
			rect(
				i * 34,
				0,
				1,
				79,
				home ? "rgba(255,255,255,0.05)" : "rgba(255,255,255,0.2)",
			);
		for (let i = -4; i < 9; i++) {
			const x = i * 118;
			const kind = ((i % 3) + 3) % 3;
			if (kind === 0) {
				poster(x + 26, 22, 18, 22, i % 2 ? accent : "#c9a06b", home);
			} else if (kind === 1) {
				rect(x + 46, 42, 30, 2, home ? "#8b7765" : "#b99a78");
				books(x + 49, 42);
			} else {
				rect(x + 46, 6, 1, 10, "#8d8478");
				rect(x + 40, 16, 14, 9, home ? "#c9b58c" : "#d8c4a0");
				rect(x + 42, 22, 3, 8, "#6f8d6a");
				rect(x + 47, 23, 3, 9, "#7f9c72");
			}
			rect(x + 100, 0, 1, 9, "#8d8478");
			rect(x + 94, 8, 13, 5, home ? "#f0d79a" : "#f4ecc9");
			glow(x + 100, 12, 22, "rgba(255,230,170,0.18)");
		}
	};
	const room = (story: Story, tick: number, home: boolean): void => {
		const accent = ACCENTS[story.palette];
		gradient(home ? "#a4979b" : "#ead8b9", home ? "#c8ac8a" : "#e7d6b5");
		ceilingLight(126, 58, home);
		floor(story.cameraX, home ? "#998169" : "#bfa78d");
		ctx.save();
		ctx.translate(-story.cameraX, 0);
		roomWall(accent, home);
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
			// 串灯与挂画
			for (let i = 0; i < 9; i++) {
				const x = 232 + i * 13;
				rect(x, 14 + (i % 2), 1, 6, "#8f8272");
				rect(
					x - 1,
					20 + (i % 2),
					3,
					3,
					["#f2cf8d", "#e8dcc0", "#d9a9a2"][i % 3],
				);
			}
			poster(216, 30, 16, 20, accent, true);
			poster(300, 28, 12, 15, "#d9b276", true);
			books(242, 42);
			books(242, 62);
			rect(280, 66, 64, 21, "#8ca092");
			rect(276, 61, 12, 26, "#799182");
			rect(338, 61, 12, 26, "#799182");
			rect(311, 66, 18, 10, "#d2b58c");
			rect(351, 74, 79, 12, "#b09a82");
			rect(351, 68, 79, 11, "#c7cfb1");
			rect(350, 65, 25, 8, "#e1d9bf");
			// 厨房台面上的水壶与两只杯子
			rect(364, 62, 8, 4, "#d9d3bd");
			rect(365, 58, 6, 4, "#c7856b");
			rect(375, 63, 3, 3, "#e7dfc6");
			rect(331, 30, 2, 32, "#8a7764");
			rect(320, 23, 25, 13, "#ebca8c");
			glow(333, 34, 58, "rgba(255,218,144,0.25)");
			rect(269, 63, 2, 24, "#98775b");
			rect(264, 80, 13, 12, "#bd8b57");
			rect(268, 83, 4, 4, "#6c594e");
			// 地毯、茶几、宠物食盆与猫爬架
			rect(200, 89, 86, 8, "#a89279");
			rect(204, 91, 78, 4, "#bda88c");
			rect(246, 78, 40, 4, "#a98a68");
			rect(250, 82, 3, 7, "#8d7358");
			rect(279, 82, 3, 7, "#8d7358");
			rect(258, 74, 9, 4, "#d5c9a8");
			rect(212, 90, 10, 3, "#7c9a92");
			rect(212, 89, 3, 2, "#e0b478");
			rect(386, 58, 4, 30, "#a68a6d");
			rect(378, 52, 20, 4, "#c1a27c");
			rect(392, 44, 3, 12, "#c1a27c");
			plant(450, 74, "#a6c79a");
		} else {
			// 床：木床架 + 床垫 + 枕头 + 被子，主角躺下时正好落在床面
			rect(26, 86, 86, 5, "#9a7f62");
			rect(28, 91, 4, 4, "#7f6851");
			rect(104, 91, 4, 4, "#7f6851");
			rect(26, 76, 86, 11, "#efe7d2");
			rect(28, 77, 20, 6, "#dfd3b6");
			rect(52, 76, 60, 12, accent);
			rect(52, 76, 60, 3, "#f5ead1");
			for (let i = 0; i < 7; i++) rect(56 + i * 8, 82, 3, 1, "#f2e4c8");
			rect(22, 62, 8, 30, "#a98b6c");
			rect(24, 64, 4, 26, "#bfa184");
			// 床头柜：小台灯 + 闹钟
			rect(2, 72, 18, 5, "#a98b6c");
			rect(3, 77, 3, 12, "#8a6f56");
			rect(15, 77, 3, 12, "#8a6f56");
			rect(6, 66, 4, 6, "#d7cbb2");
			rect(7, 62, 2, 5, "#f0dfb0");
			rect(12, 64, 5, 7, "#c9b79a");
			rect(13, 65, 3, 4, "#efe6cb");
			// 拖鞋与地毯
			rect(120, 86, 6, 3, "#c98a72");
			rect(128, 86, 6, 3, "#c98a72");
			rect(120, 90, 70, 6, "#b6a189");
			rect(124, 92, 62, 2, "#c7b296");
			clockFace(98, 28, tick);
			window(138, 11, 80, false, tick);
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
			plant(177, 73, "#9ec195");
			// 洗衣机与脏衣篮
			rect(316, 64, 22, 19, "#dad8c8");
			rect(318, 67, 18, 13, "#bfc5bf");
			ring(327, 73, 5, "#8e9a97");
			rect(332, 36, 20, 26, "#d3c3a2");
			rect(335, 30, 14, 6, "#c2ad8c");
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
		const accent = ACCENTS[story.palette];
		gradient(night ? "#6d7096" : "#a1c9d0", night ? "#dfb29a" : "#e9dfba");
		for (let i = 0; i < 4; i++) {
			const x = (i * 96 - (story.worldX * 0.06 + tick / 900)) % 384;
			cloud(
				((x + 384) % 384) - 40,
				12 + (i % 3) * 9,
				0.8 + (i % 2) * 0.4,
				night ? "#7b7fa0" : "#e7ece2",
			);
		}
		city(story.worldX * 0.18, night, tick);
		// 远处车道：车流从店铺与行道树之间穿过
		rect(0, 60, 360, 12, night ? "#4e4f5e" : "#7d8a8c");
		rect(0, 60, 360, 2, night ? "#6d6f7d" : "#c2cbbd");
		rect(0, 70, 360, 3, "#c9d0bd");
		for (let i = -1; i < 4; i++) {
			const x = ((((i * 128 - story.worldX * 0.42) % 512) + 512) % 512) - 40;
			car(x, 62, night, ["#c97a66", "#7b9fb0", "#c7ae76"][(i + 4) % 3]);
		}
		ctx.save();
		ctx.translate(-story.cameraX, 0);
		rect(-220, 72, 920, 24, night ? "#8f8d99" : "#b3c0ba");
		// 人行道砖缝
		for (let i = -6; i < 22; i++) {
			rect(i * 48, 73, 1, 23, night ? "#7e7c88" : "#8e9d9a");
			rect(i * 48 + 12, 84, 24, 1, night ? "#82808c" : "#93a19e");
		}
		// 画面最下方是车行道：主角走人行道，前景留一条有车流的路
		rect(-220, 96, 920, 2, "#d9d6bd");
		rect(-220, 98, 920, 8, night ? "#5b5c6b" : "#8c9698");
		for (let i = -8; i < 30; i++)
			rect(i * 34, 102, 14, 1, night ? "#b9b6b0" : "#e8e6d2");
		// 一段街 = 店铺 + 行道树 + 路灯 + 长椅 / 售货机
		for (let i = -2; i < 5; i++) {
			const x = i * 168;
			rect(x, 26, 54, 34, night ? "#7f7a83" : "#cfc4a8");
			awning(x - 2, 40, 58, i % 2 ? accent : "#c9a06b", night);
			rect(x + 6, 46, 42, 13, night ? "#e6d5a4" : "#bcd8d4");
			rect(x + 8, 48, 38, 9, night ? "#f2e2b4" : "#d5e7e0");
			rect(x + 2, 50, 4, 10, night ? "#6c6a72" : "#a89178");
			rect(x + 44, 26, 8, 16, night ? "#8d7f7a" : "#e8ddc0");
			rect(x + 45, 28, 6, 3, accent);
			if (night) glow(x + 26, 54, 36, "rgba(255,224,160,0.22)");
			tree(x + 66, 72, night, i % 3 === 0 ? 1 : i % 3 === 1 ? 0.82 : 0.92);
			const lx = x + 104;
			rect(lx, 30, 2, 42, night ? "#6f7573" : "#8c9292");
			rect(lx - 4, 27, 10, 4, night ? "#f0d795" : "#c5cebd");
			if (night) glow(lx + 1, 30, 34, "rgba(255,214,150,0.3)");
			if (i % 2 === 0) {
				bench(x + 116, 88, night);
				bin(x + 92, 90, night);
			} else vending(x + 124, 94, night);
		}
		// 停在路边的两辆共享单车
		for (const x of [12, 34]) {
			ring(x, 90, 4.5, "#5c6b72");
			ring(x + 13, 90, 4.5, "#5c6b72");
			line(x, 90, x + 6, 83, "#5c6b72");
			line(x + 6, 83, x + 13, 90, "#5c6b72");
			line(x + 13, 90, x + 9, 79, "#5c6b72");
			line(x + 9, 79, x + 14, 79, "#5c6b72");
		}
		walker(74, 92, night ? "#7b6f7a" : "#b8a08c", 0);
		walker(430, 92, night ? "#6f7b74" : "#a9b39c", 2);
		ctx.restore();
	};
	const station = (story: Story, tick: number, night: boolean): void => {
		const accent = ACCENTS[story.palette];
		gradient(night ? "#9ca6bb" : "#c1d0c8", night ? "#b6afbc" : "#e0ddc7");
		rect(0, 78, 360, 28, night ? "#7e888c" : "#939fa1");
		ceilingLight(40, 50, night);
		ceilingLight(150, 50, night);
		ceilingLight(262, 50, night);
		ctx.save();
		ctx.translate(-story.cameraX, 0);
		// 地砖与站台盲道
		for (let i = -6; i < 22; i++)
			rect(i * 44, 78, 1, 28, night ? "#76818a" : "#8b979c");
		rect(-280, 92, 940, 1, night ? "#76818a" : "#8b979c");
		for (let i = 0; i < 74; i++)
			rect(-280 + i * 9, 97, 6, 3, night ? "#b99554" : "#d2ac6a");
		for (let i = -3; i < 10; i++) {
			rect(i * 70, 12, 3, 66, "#adbcb5");
			rect(i * 70 + 10, 27, 34, 21, "#d5d9c3");
		}
		// 悬挂导向牌
		for (const x of [-140, 250]) {
			rect(x, 0, 2, 9, "#9aa8a2");
			rect(x - 28, 9, 56, 11, "#4f6f74");
			rect(x - 24, 12, 22, 2, "#dbe4c8");
			rect(x + 2, 12, 16, 2, "#9fc0a8");
			rect(x + 22, 11, 5, 5, "#d9b46a");
		}
		// 站名灯箱、线路图与广告
		rect(60, 6, 92, 9, "#4f6f74");
		for (let i = 0; i < 9; i++) rect(66 + i * 9, 9, 5, 3, "#dbe4c8");
		rect(206, 6, 84, 9, "#5c7a7e");
		for (let i = 0; i < 8; i++) rect(212 + i * 9, 9, 5, 3, "#cfe0c0");
		poster(198, 20, 22, 30, accent, night);
		poster(160, 22, 16, 22, "#d9b276", night);
		poster(-76, 20, 20, 26, "#8fb7c9", night);
		window(22, 18, 65, night, tick);
		// 售票机与闸机排
		rect(-46, 52, 24, 31, night ? "#89979c" : "#a6b8bb");
		rect(-43, 55, 18, 12, "#5f7c86");
		rect(-41, 57, 14, 8, "#cdd9c6");
		rect(-38, 69, 9, 4, "#57696e");
		rect(-46, 74, 24, 3, "#7b8b8d");
		for (const x of [104, 136, 184]) {
			rect(x, 58, 16, 25, "#7f9499");
			rect(x + 2, 56, 12, 3, "#a8c9b3");
			rect(x + 5, 60, 6, 3, story.worldX > x ? "#8fd0a2" : "#d7806f");
			rect(x + 3, 69, 10, 6, "#b8c6bf");
		}
		const width = story.worldX > 114 ? 3 : 22;
		rect(130, 64, width, 3, "#d9c495");
		rect(188, 25, 84, 7, "#64867f");
		for (let i = 0; i < 8; i++) rect(194 + i * 9, 27, 4, 2, "#d9dfba");
		// 扶梯
		for (let i = 0; i < 7; i++) {
			rect(190 + i * 13, 78 - i * 4, 14, 3, "#bec7bc");
			rect(192 + i * 13, 81 - i * 4, 12, 3, "#929f9e");
		}
		line(346, 60, 360, 44, "#8e9b98", 2);
		// 自动售货机、垃圾桶、长椅与候车的人
		vending(392, 96, night);
		bin(300, 90, night);
		bench(-120, 88, night);
		walker(370, 90, "#b8a08c", 0);
		walker(-96, 88, "#a9b39c", 1);
		ctx.restore();
	};
	const train = (story: Story, tick: number, night: boolean): void => {
		const accent = ACCENTS[story.palette];
		gradient(night ? "#a3acc0" : "#d0dbcf", night ? "#a79eb3" : "#b9c9bf");
		rect(0, 78, 360, 28, night ? "#6f7f85" : "#7f8e92");
		// 车顶灯带与扶手横杆
		rect(0, 4, 360, 3, night ? "#d9e0d2" : "#e6ead9");
		ceilingLight(36, 70, night);
		ceilingLight(160, 70, night);
		ceilingLight(274, 60, night);
		rect(0, 12, 360, 2, "#cdd8cd");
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
			// 窗外掠过的灯带，强化行驶感
			for (let k = 0; k < 3; k++)
				rect(
					x + ((k * 29 + tick / 40) % 72),
					26 + k * 12,
					3,
					1,
					night ? "#f2dca8" : "#e4ece0",
				);
			ctx.fillStyle = "rgba(255,255,255,0.07)";
			ctx.beginPath();
			ctx.moveTo(x + 8, 61);
			ctx.lineTo(x + 30, 20);
			ctx.lineTo(x + 40, 20);
			ctx.lineTo(x + 18, 61);
			ctx.fill();
			ctx.restore();
			rect(x + 34, 20, 2, 41, "#bdcac2");
			// 车窗上方的广告位，四扇窗各换一种颜色
			rect(x + 4, 8, 30, 6, ["#c97a66", "#7b9fb0", "#c7ae76", accent][i % 4]);
			rect(x + 4, 8, 30, 1, "#f0ead6");
			// 座椅、座椅分隔与坐着的乘客
			rect(x - 2, 69, 76, 9, night ? "#8997b3" : "#86a7a9");
			rect(x - 2, 78, 76, 3, "#5a777e");
			for (let k = 0; k < 4; k++) {
				rect(x + 2 + k * 18, 69, 16, 7, night ? "#93a2c0" : "#9dbcbb");
				rect(x + 2 + k * 18, 69, 16, 1, "#cfe0d8");
			}
		}
		// 吊环与立杆
		for (let x = 26; x < 340; x += 26) {
			if (Math.abs(x - 96) < 12 || Math.abs(x - 220) < 12) continue;
			strap(x, 14, night ? "#c3cdc8" : "#8fa2a2");
		}
		for (const x of [83, 263]) {
			rect(x, 12, 2, 80, "#dce2d5");
			rect(x + 7, 12, 1, 13, "#859994");
			rect(x + 4, 25, 8, 5, "#d9e0d2");
		}
		// 报站屏与线路图
		rect(148, 9, 62, 6, "#668179");
		for (let i = 0; i < 7; i++) {
			const active = i === 3;
			rect(153 + i * 8, 11, 3, 2, active ? "#f2e2a8" : "#cdddb0");
		}
		rect(112, 30, 26, 16, "#dfe4cd");
		for (let i = 0; i < 3; i++) rect(115, 33 + i * 4, 20 - i * 4, 2, "#9bb1a4");
		// 乘客：门口站一个、座位上低头看手机、另一头靠着门
		walker(64, 74, night ? "#7b6f7a" : "#b8a08c", 0);
		rect(196, 52, 10, 17, night ? "#8a7f96" : "#b69fa6");
		rect(198, 44, 7, 8, "#e4c4a7");
		rect(196, 42, 10, 4, "#5b5459");
		rect(203, 58, 5, 9, "#c9b58c");
		rect(252, 42, 10, 11, "#e4c4a7");
		rect(251, 40, 12, 4, "#686168");
		rect(249, 54, 15, 18, "#9da88f");
		rect(251, 72, 6, 10, "#576b78");
		rect(259, 72, 6, 10, "#576b78");
		// 地板的黄线与行李
		rect(0, 90, 360, 1, night ? "#b9b082" : "#c9b97c");
		rect(219, 83, 14, 13, "#b3967f");
		rect(222, 79, 8, 4, "#8b867b");
		rect(219, 86, 14, 1, "#cdb399");
		rect(6, 88, 20, 12, "#8fa6a4");
		rect(6, 88, 20, 2, "#b4c8c2");
	};
	const bus = (story: Story, tick: number, night: boolean): void => {
		const accent = ACCENTS[story.palette];
		gradient(night ? "#a5aec2" : "#dde6d5", night ? "#a29bb0" : "#b8c6ba");
		rect(0, 78, 360, 28, night ? "#66747a" : "#6f7f83");
		// 车顶与两条灯带
		rect(0, 3, 360, 4, night ? "#d9e0d2" : "#e8ecdc");
		ceilingLight(28, 88, night);
		ceilingLight(154, 90, night);
		ceilingLight(276, 70, night);
		rect(0, 11, 360, 2, "#c6d2c5");
		// 三扇大车窗，窗外街景比地铁更近
		for (let i = 0; i < 3; i++) {
			const x = 20 + i * 112;
			rect(x - 4, 15, 104, 50, "#7d8b8a");
			ctx.save();
			ctx.beginPath();
			ctx.rect(x, 18, 96, 44);
			ctx.clip();
			ctx.fillStyle = night ? "#5f6280" : "#a9ccd2";
			ctx.fillRect(x, 18, 96, 44);
			ctx.save();
			ctx.translate(x, -10);
			city(story.worldX * 0.5 + tick / 80, night, tick);
			ctx.restore();
			ctx.fillStyle = "rgba(255,255,255,0.07)";
			ctx.beginPath();
			ctx.moveTo(x + 10, 62);
			ctx.lineTo(x + 40, 18);
			ctx.lineTo(x + 52, 18);
			ctx.lineTo(x + 22, 62);
			ctx.fill();
			ctx.restore();
			rect(x + 46, 18, 2, 44, "#b3c1b6");
			// 窗上方的广告条
			rect(x + 2, 7, 46, 5, ["#c97a66", "#7b9fb0", accent][i % 3]);
			// 靠窗长椅与坐着的乘客
			rect(x - 4, 68, 104, 10, night ? "#7f8caf" : "#7fa1a4");
			rect(x - 4, 78, 104, 3, "#4f6b73");
			for (let k = 0; k < 3; k++) {
				rect(x + 2 + k * 34, 62, 30, 8, night ? "#8b98bb" : "#93b3b4");
				rect(x + 2 + k * 34, 62, 30, 1, "#d7e4da");
			}
		}
		// 天花板扶手、吊环与黄色立杆
		rect(0, 12, 360, 2, "#c3cfc4");
		for (let x = 30; x < 350; x += 30)
			strap(x, 14, night ? "#c3cdc8" : "#94a6a4");
		for (const x of [56, 168, 300]) {
			rect(x, 12, 3, 78, "#e3cf88");
			rect(x, 12, 1, 78, "#f5e6ad");
		}
		// 坐在靠窗座位上的乘客，只露头和肩
		for (const [x, coat] of [
			[42, "#8f7f96"],
			[118, "#7f8f9c"],
			[240, "#9c8b78"],
		] as const) {
			rect(x, 52, 10, 10, "#e4c4a7");
			rect(x - 1, 50, 12, 4, "#5b5459");
			rect(x - 3, 61, 16, 7, coat);
		}
		// 报站屏、下车按钮与线路号
		rect(96, 6, 56, 7, "#4d6159");
		rect(100, 8, 24, 3, "#f0b45f");
		rect(100, 8, 24, 1, "#ffd89a");
		rect(126, 8, 20, 3, "#7ea08c");
		rect(324, 24, 9, 9, "#c96a5f");
		rect(326, 26, 5, 2, "#f2ddc0");
		rect(20, 6, 20, 8, "#f0e6c4");
		rect(23, 8, 5, 4, "#c96a5f");
		rect(30, 9, 7, 2, "#7d8b8a");
		// 上车门的刷卡机与司机隔断
		rect(338, 44, 10, 16, "#5d6f72");
		rect(339, 46, 8, 6, "#9fd0c4");
		rect(348, 8, 3, 70, "#cbd4c5");
		rect(0, 8, 16, 70, "#c2cdc0");
		rect(2, 14, 12, 34, "#9fb3ad");
		rect(3, 16, 10, 10, "#7d9390");
		// 司机
		rect(5, 26, 7, 8, "#e4c4a7");
		rect(4, 24, 9, 3, "#3f4a52");
		rect(3, 34, 12, 12, "#5d7480");
		ring(16, 40, 4, "#4b5a62");
		// 地板：台阶、防滑条与行李
		rect(0, 88, 360, 1, "#c9b56f");
		rect(0, 96, 360, 2, "#5c6b6d");
		rect(24, 84, 16, 12, "#a48f76");
		rect(24, 84, 16, 2, "#c4ae8e");
		rect(200, 84, 26, 13, "#8fa6a4");
		rect(200, 84, 26, 2, "#b8cbc4");
	};
	const busStop = (story: Story, tick: number, night: boolean): void => {
		gradient(night ? "#6d7096" : "#a6cdd2", night ? "#e2b49c" : "#ecdfb6");
		for (let i = 0; i < 4; i++) {
			const x = (i * 104 - (story.worldX * 0.05 + tick / 1000)) % 416;
			cloud(
				((x + 416) % 416) - 46,
				10 + (i % 3) * 8,
				0.9 + (i % 2) * 0.35,
				night ? "#7b7fa0" : "#e9eee4",
			);
		}
		city(story.worldX * 0.16, night, tick);
		// 远处车道与驶过的公交
		rect(0, 58, 360, 3, "#7f8b83");
		rect(0, 61, 360, 11, night ? "#4e4f5e" : "#7d8a8c");
		const busX = ((((story.worldX * 0.5 + tick / 60) % 520) + 520) % 520) - 140;
		rect(busX, 52, 92, 20, night ? "#8d9fb2" : "#7fb4b6");
		rect(busX, 52, 92, 5, "#f0e6c4");
		rect(busX + 6, 58, 22, 11, night ? "#cfd9d8" : "#d8e6e2");
		rect(busX + 34, 58, 22, 11, night ? "#cfd9d8" : "#d8e6e2");
		rect(busX + 62, 58, 22, 11, night ? "#cfd9d8" : "#d8e6e2");
		rect(busX + 2, 68, 8, 4, "#3f4a52");
		rect(busX + 80, 68, 8, 4, "#3f4a52");
		if (night) rect(busX + 90, 56, 3, 2, "#ffe0a0");
		rect(0, 72, 360, 4, "#c9d0bd");
		rect(0, 76, 420, 30, night ? "#8f8d99" : "#b3c0ba");
		ctx.save();
		ctx.translate(-story.cameraX, 0);
		// 人行道砖缝与盲道
		for (let i = -4; i < 14; i++)
			rect(i * 52, 77, 1, 29, night ? "#7e7c88" : "#8e9d9a");
		for (let i = 0; i < 10; i++)
			rect(96 + i * 7, 96, 4, 3, night ? "#c3a26c" : "#d9b878");
		// 候车亭：顶棚、玻璃背板、立柱、长椅与站牌
		rect(84, 17, 132, 4, "#d5d2bb");
		rect(84, 21, 132, 4, night ? "#7b8a92" : "#94b0b0");
		rect(84, 25, 132, 3, night ? "#5f6f76" : "#7d9899");
		rect(84, 78, 132, 2, night ? "#5f6f76" : "#7d9899");
		rect(88, 28, 3, 52, "#8e9c9b");
		rect(209, 28, 3, 52, "#8e9c9b");
		rect(91, 30, 118, 44, "rgba(212,232,230,0.16)");
		for (let i = 1; i < 4; i++) rect(91 + i * 30, 30, 1, 44, "#c2d2ce");
		bench(100, 86, night);
		// 线路板与广告
		rect(148, 40, 34, 38, "#4f6b73");
		rect(150, 42, 30, 30, "#e4e8d4");
		for (let i = 0; i < 6; i++)
			rect(152, 45 + i * 5, 20 - (i % 3) * 4, 1, "#8d9c95");
		rect(150, 74, 30, 4, "#c96a5f");
		poster(190, 42, 20, 30, "#9fb7c9", night);
		// 站牌：杆子、公交车图标与线路号
		rect(60, 24, 3, 68, "#8b9797");
		rect(44, 18, 52, 24, "#3f6f8f");
		rect(46, 20, 48, 20, "#eaf1e6");
		rect(50, 26, 14, 9, "#4f7f9c");
		rect(51, 28, 12, 4, "#dbe8ea");
		rect(50, 35, 3, 2, "#3f4a52");
		rect(61, 35, 3, 2, "#3f4a52");
		rect(68, 25, 6, 8, "#c96a5f");
		rect(76, 25, 6, 8, "#c96a5f");
		rect(84, 25, 6, 8, "#7a9a6f");
		for (let i = 0; i < 3; i++) rect(68, 36 + i * 1, 22, 1, "#8fa39c");
		rect(58, 44, 22, 26, "#e2dcc4");
		for (let i = 0; i < 5; i++)
			rect(60, 47 + i * 5, 18 - (i % 2) * 5, 1, "#8d9c95");
		// 售货机、垃圾桶、树与路灯
		vending(240, 96, night);
		bin(286, 90, night);
		tree(318, 74, night);
		rect(348, 30, 2, 46, night ? "#6f7573" : "#8c9292");
		rect(344, 27, 10, 4, night ? "#f0d795" : "#c5cebd");
		if (night) glow(349, 30, 34, "rgba(255,214,150,0.3)");
		walker(196, 88, night ? "#7b6f7a" : "#b8a08c", 1);
		ctx.restore();
	};
	const office = (story: Story, tick: number): void => {
		const accent = ACCENTS[story.palette];
		gradient("#bde0cc", "#8bbfb3");
		ceilingLight(52, 48, false);
		ceilingLight(150, 48, false);
		ceilingLight(250, 48, false);
		floor(story.cameraX, "#939f9d");
		ctx.save();
		ctx.translate(-story.cameraX, 0);
		for (let i = -2; i < 7; i++) {
			const x = 17 + i * 84;
			window(x, 13, 65, false, 0);
			for (let j = 0; j < 3; j++) rect(x, 14 + j * 4, 65, 1, "#adbbb0");
		}
		// 白板与便利贴
		rect(60, 26, 46, 30, "#eff0e4");
		rect(58, 24, 50, 3, "#9aa8a4");
		for (let i = 0; i < 3; i++)
			rect(
				63,
				32 + i * 7,
				20 + (i % 2) * 12,
				1,
				["#8fb3c9", "#c9a06b", "#a6b58a"][i],
			);
		for (let i = 0; i < 4; i++)
			rect(
				88 + (i % 2) * 5,
				30 + Math.floor(i / 2) * 8,
				4,
				4,
				["#e8cc7d", "#d99a9a", "#a9c9b4", "#c9b6d9"][i],
			);
		// 另一组工位与同事
		rect(96, 68, 58, 4, "#cfd8c6");
		rect(100, 72, 3, 15, "#7f9391");
		rect(147, 72, 3, 15, "#7f9391");
		rect(112, 44, 20, 16, "#5d7480");
		rect(114, 46, 16, 12, "#334f62");
		rect(118, 62, 8, 6, "#74898e");
		rect(136, 56, 9, 12, "#9db0a8");
		rect(137, 48, 7, 9, "#e0bfa2");
		rect(136, 46, 9, 3, "#5b5459");
		// 主工位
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
		// 显示器上的便利贴与键盘
		rect(224, 40, 5, 4, "#e8cc7d");
		rect(230, 38, 4, 4, "#d99a9a");
		rect(203, 64, 18, 3, "#b9c6bd");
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
		plant(319, 76, "#a6c79a");
		cat(223, 83, tick);
		rect(304, 20, 19, 25, "#e3d9b7");
		for (let i = 0; i < 3; i++) rect(307, 25 + i * 5, 12 - i * 3, 2, "#9cb2a3");
		// 饮水机、打印机与文件架
		rect(20, 60, 10, 24, "#c7d4c9");
		rect(22, 56, 6, 5, "#8fb7c9");
		rect(22, 66, 6, 3, "#7f9c9a");
		rect(36, 64, 16, 20, "#b9c2b8");
		rect(38, 68, 12, 3, "#7d8c8a");
		rect(38, 74, 12, 6, "#d5d2c0");
		rect(290, 76, 12, 3, "#c2b394");
		rect(293, 71, 6, 3, "#cfa875");
		// 挂钟
		clockFace(322, 22, tick);
		rect(348, 84, 8, 8, accent);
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
			case "busStop":
				busStop(story, tick, false);
				break;
			case "busStopDusk":
				busStop(story, tick, true);
				break;
			case "bus":
				bus(story, tick, false);
				break;
			case "busDusk":
				bus(story, tick, true);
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
