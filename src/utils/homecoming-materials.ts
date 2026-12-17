import * as T from "three";

// 按材质共享画布和纹理。生成后交给显卡做缩小过滤，避免远处木纹闪烁。
export function cottageMaterials() {
	let seed = 773;
	function random() {
		seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
		return seed / 4294967296;
	}
	const textures: T.CanvasTexture[] = [];
	function paint(
		w: number,
		h: number,
		draw: (ctx: CanvasRenderingContext2D) => void,
	) {
		const c = document.createElement("canvas");
		c.width = w;
		c.height = h;
		const ctx = c.getContext("2d") as CanvasRenderingContext2D;
		draw(ctx);
		const map = new T.CanvasTexture(c);
		map.colorSpace = T.SRGBColorSpace;
		map.anisotropy = 4;
		textures.push(map);
		return map;
	}
	function grain(kind: "timber" | "stone" | "fabric") {
		const map = paint(512, 256, (c) => {
			const pixels = c.createImageData(512, 256);
			for (let y = 0; y < 256; y++) {
				for (let x = 0; x < 512; x++) {
					const t =
						y +
						2 * Math.sin(x * 0.036 + y * 0.05) +
						4 * Math.sin(x * 0.014 + y * 0.11);
					const band =
						Math.sin(t * 1.32) + Math.sin(t * 0.58) + Math.cos(t * 0.25);
					const v =
						kind === "timber"
							? 224 +
								band * 6 +
								random() * 19 -
								28 * Math.abs(Math.sin(t * 0.22)) ** 22
							: kind === "fabric"
								? 201 + random() * 36 + ((x + y) % 2) * 18
								: 204 + random() * 45 + 8 * Math.sin(x * 0.08 + t * 0.09);
					const at = (y * 512 + x) * 4;
					pixels.data[at] = pixels.data[at + 1] = pixels.data[at + 2] = v;
					pixels.data[at + 3] = 255;
				}
			}
			c.putImageData(pixels, 0, 0);
			if (kind === "timber")
				for (let i = 0; i < 23; i++) {
					c.fillStyle = "rgba(65,32,24,.14)";
					c.fillRect(
						random() * 512,
						random() * 256,
						random() * 190,
						random() * 2,
					);
				}
			if (kind === "stone") {
				for (let i = 0; i < 850; i++) {
					c.fillStyle = i % 2 ? "rgba(85,60,40,.26)" : "rgba(255,245,220,.4)";
					c.fillRect(
						random() * 512,
						random() * 256,
						random() * 6,
						random() * 4,
					);
				}
			}
		});
		return new T.MeshLambertMaterial({ map });
	}
	const windowMap = paint(256, 256, (c) => {
		const g = c.createLinearGradient(0, 0, 0, 256);
		g.addColorStop(0, "#b9562e");
		g.addColorStop(0.46, "#ffc269");
		g.addColorStop(0.74, "#fff3bc");
		g.addColorStop(1, "#e98942");
		c.fillStyle = g;
		c.fillRect(0, 0, 256, 256);
		for (const s of [-1, 1]) {
			c.save();
			c.translate(s === 1 ? 0 : 256, 0);
			c.scale(s, 1);
			for (let i = 0; i < 6; i++) {
				c.beginPath();
				c.moveTo(92 - i * 12, 0);
				c.quadraticCurveTo(69 - i * 11, 111, 19 - i * 4, 161);
				c.lineTo(45 - i * 8, 256);
				c.lineTo(0, 256);
				c.lineTo(0, 0);
				c.fillStyle = "rgba(124,49,37,.23)";
				c.fill();
			}
			c.restore();
		}
	});
	const windowLight = new T.MeshBasicMaterial({ map: windowMap });
	const print = paint(768, 384, (c) => {
		const grad = c.createLinearGradient(0, 0, 0, 384);
		grad.addColorStop(0, "#536c8a");
		grad.addColorStop(0.52, "#fac9a5");
		grad.addColorStop(0.53, "#507b91");
		grad.addColorStop(1, "#253a55");
		c.fillStyle = grad;
		c.fillRect(0, 0, 768, 384);
		c.fillStyle = "#fff3c0";
		c.beginPath();
		c.arc(492, 146, 55, 0, Math.PI * 2);
		c.fill();
		for (let i = 0; i < 3; i++) {
			c.fillStyle = ["#837882", "#46586c", "#1f3647"][i];
			c.beginPath();
			c.moveTo(0, 220 + i * 29);
			for (let x = 0; x <= 768; x += 8)
				c.lineTo(
					x,
					175 +
						32 * i +
						Math.sin(x * 0.016 + i * 2) * 24 +
						Math.cos(x * 0.032) * 12 +
						random() * 7 -
						(x - 466) ** 2 * 0.00039,
				);
			c.lineTo(768, 220 + i * 29);
			c.fill();
		}
		for (let i = 0; i < 245; i++) {
			c.fillStyle = i % 3 ? "#f5dab591" : "#b8d6de73";
			c.fillRect(
				492 + (random() - 0.5) * 210,
				237 + random() * 147,
				random() * 42,
				2,
			);
		}
		for (let i = 0; i < 3500; i++) {
			c.fillStyle = "#fff8df2a";
			c.fillRect(random() * 768, random() * 384, 2, 2);
		}
	});
	const scenePrint = new T.MeshBasicMaterial({ map: print });
	const rug = paint(1024, 512, (c) => {
		c.translate(512, 256);
		c.scale(2, 1);
		for (const [r, color] of [
			[256, "#613335"],
			[249, "#deaa75"],
			[244, "#843e37"],
			[218, "#e6bb88"],
			[214, "#70363b"],
			[204, "#a55543"],
			[135, "#c57551"],
			[129, "#914538"],
			[110, "#efc891"],
			[105, "#783539"],
		] as const) {
			c.beginPath();
			c.arc(0, 0, r, 0, 2 * Math.PI);
			c.fillStyle = color;
			c.fill();
		}
		for (let i = 0; i < 64; i++) {
			c.rotate(Math.PI / 32);
			c.fillStyle = i % 2 ? "#efd09c" : "#d88a60";
			c.save();
			c.translate(230, 0);
			c.rotate(0.785);
			c.fillRect(-7, -7, 14, 14);
			c.restore();
			c.fillRect(189, -1, 9, 2);
			if (i % 4 === 0) {
				c.beginPath();
				c.ellipse(161, 0, 19, 7, 0, 0, Math.PI * 2);
				c.fill();
			}
		}
		for (let i = 0; i < 8000; i++) {
			c.fillStyle = "#30192729";
			c.fillRect(random() * 512 - 256, random() * 512 - 256, 2, 1);
		}
	});
	function botanical(night: boolean) {
		const map = paint(512, 384, (c) => {
			c.fillStyle = night ? "#223949" : "#f3d6ab";
			c.fillRect(0, 0, 512, 384);
			c.fillStyle = night ? "#efb75f" : "#c05b42";
			c.beginPath();
			c.arc(night ? 354 : 168, 156, 110, 0, Math.PI * 2);
			c.fill();
			for (let j = 0; j < 7; j++) {
				c.save();
				c.translate(256, 410);
				c.rotate((j - 3) * 0.308);
				const h = 140 + random() * 228;
				c.strokeStyle = c.fillStyle = (
					night
						? ["#5a837a", "#9ab392", "#2f5652"]
						: ["#2a4744", "#587269", "#244a50"]
				)[j % 3];
				c.lineWidth = 5;
				c.beginPath();
				c.moveTo(0, 0);
				c.lineTo(0, -h);
				c.stroke();
				for (let i = 0; i < 9; i++) {
					const s = i % 2 === 0 ? -1 : 1;
					c.beginPath();
					c.ellipse(s * 18, -h + i * 25, 11, 37, s * 0.7, 0, Math.PI * 2);
					c.fill();
				}
				c.restore();
			}
		});
		return new T.MeshBasicMaterial({ map });
	}
	const editor = new T.MeshBasicMaterial({
		map: paint(768, 432, (c) => {
			c.fillStyle = "#162b3a";
			c.fillRect(0, 0, 768, 432);
			c.fillStyle = "#304257";
			c.fillRect(0, 0, 768, 39);
			c.fillRect(0, 39, 137, 393);
			for (let i = 0; i < 3; i++) {
				c.fillStyle = ["#ff827c", "#ffc875", "#74d5be"][i];
				c.beginPath();
				c.arc(21 + i * 26, 20, 7, 0, Math.PI * 2);
				c.fill();
			}
			c.font = "500 17px monospace";
			c.fillStyle = "#e8e2d0";
			c.fillText("jojostar  /  home.ts", 318, 26);
			for (let i = 0; i < 16; i++) {
				const y = i * 22 + 60;
				c.fillStyle = "#8a9daa";
				c.fillText(String(i + 1), 152, y + 6);
				if (i < 10) {
					c.fillStyle = "#839dba";
					c.fillRect(16, y, 46 + random() * 52, 5);
				}
				let x = 198 + (i % 5) * 15;
				for (let j = 0; j < 2 + random() * 4; j++) {
					c.fillStyle = ["#8ad5d6", "#b99de5", "#ffd38c", "#d6e2e7"][
						Math.floor(random() * 4)
					];
					const w = 22 + random() * 58;
					c.fillRect(x, y, w, 7);
					x += w + 10;
				}
			}
		}),
	});
	return {
		editor,
		dayArt: botanical(false),
		nightArt: botanical(true),
		timber: grain("timber"),
		stone: grain("stone"),
		fabric: grain("fabric"),
		windowLight,
		scenePrint,
		carpet: new T.MeshLambertMaterial({ map: rug }),
		dispose() {
			for (const map of textures) map.dispose();
		},
	};
}
