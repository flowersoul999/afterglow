// 每格是完整独立的手绘姿势，以脚掌为锚点，不对角色局部拉伸。
type Frame = [number, number, number, number, number];
const poses: Record<string, Frame> = {
	greet: [0, 0, 612, 624, 0.56],
	wait: [635, 0, 611, 622, 0.51],
	rest: [0, 699, 627, 485, 0.5],
	sprint: [627, 701, 627, 444, 0.5],
	sit: [0, 0, 514, 629, 0.51],
	walk: [517, 0, 737, 601, 0.5],
	loaf: [0, 693, 627, 451, 0.5],
	nap: [634, 700, 620, 468, 0.5],
};
const frames: Frame[] = [
	[0, 0, 443, 435, 0.55],
	[443, 0, 444, 435, 0.54],
	[887, 0, 443, 435, 0.53],
	[1330, 0, 444, 435, 0.53],
	[0, 444, 443, 440, 0.47],
	[443, 444, 444, 440, 0.47],
	[887, 444, 443, 440, 0.49],
	[1330, 444, 444, 440, 0.5],
];
export type Pose = {
	x: number;
	y: number;
	size: number;
	alpha: number;
	pose: string;
	pace: number;
	flip?: boolean;
	lift?: number;
};
export async function makePets(canvas: HTMLCanvasElement) {
	const ctx = canvas.getContext("2d");
	if (!ctx) throw new Error("无法创建画布");
	const [dog, cat, run] = await Promise.all(
		["retriever", "ragdoll", "stride"].map(async (name) => {
			const img = new Image();
			img.src = `/homecoming/${name}.webp`;
			await img.decode();
			return img;
		}),
	);
	let beat = 0;
	function resize() {
		const ratio = Math.min(devicePixelRatio, 1.75, 2304 / canvas.clientWidth);
		canvas.width = Math.round(canvas.clientWidth * ratio);
		canvas.height = Math.round(canvas.clientHeight * ratio);
	}
	resize();
	function paintPet(
		c: CanvasRenderingContext2D,
		p: Pose,
		animal: HTMLImageElement,
		time: number,
		pat: number,
	) {
		if (p.alpha < 0.01) return;
		const moving = p.pose === "come" || p.pose === "lead";
		const frame = moving
			? frames[(Math.floor(beat) % 4) + (p.pose === "lead" ? 4 : 0)]
			: poses[p.pose];
		const [sx, sy, sw, sh, anchor] = frame;
		const h = p.size * canvas.height;
		const w = (h * sw) / sh;
		const lift = (p.lift ?? 0) + Math.sin(pat * Math.PI) * 0.038;
		c.save();
		c.translate(p.x * canvas.width, p.y * canvas.height);
		c.globalAlpha = p.alpha;
		c.save();
		if (p.pose === "rest") c.translate(-w * 0.05, -h * 0.091);
		c.scale(w * 0.6, h * (p.pose === "rest" ? 0.16 : 0.085));
		const shade = c.createRadialGradient(0, 0, 0, 0, 0, 1);
		shade.addColorStop(0, "rgba(32,15,9,.74)");
		shade.addColorStop(1, "rgba(39,18,9,0)");
		c.fillStyle = shade;
		c.fillRect(-1, -1, 2, 2);
		c.restore();
		c.translate(0, -lift * h);
		if (p.flip) c.scale(-1, 1);
		const breath = moving ? 0 : 0.004 * Math.sin(time * 2.4);
		c.scale(1 + breath, 1 + breath);
		c.drawImage(
			moving ? run : animal,
			sx,
			sy,
			sw,
			sh,
			-w * anchor,
			-h * 0.973,
			w,
			h,
		);
		c.restore();
	}
	return {
		resize,
		paint(d: Pose, c: Pose, t: number, dt: number, pat: number) {
			beat += dt * (7 + 5 * d.pace);
			ctx.clearRect(0, 0, canvas.width, canvas.height);
			paintPet(ctx, d, dog, t, pat);
			paintPet(ctx, c, cat, t, pat);
		},
		dispose() {
			canvas.width = 0;
			canvas.height = 0;
		},
	};
}
