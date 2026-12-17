import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

export type Point = [number, number, number];
export function buildHouse(scene: T.Scene) {
	const wood = 0x83442c;
	const oak = 0xb87244;
	const walnut = 0x472938;
	const trim = 0x4a2930;
	const ivory = 0xffdfad;
	const ink = 0x242439;
	const light = 0xffcb70;
	const blue = 0x344662;
	const pi = Math.PI;
	let seed = 5732;
	function rnd() {
		seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
		return seed / 4294967296;
	}
	const boxGeo = new T.BoxGeometry();
	const sphere = new T.SphereGeometry(1, 10, 7);
	const cylinder = new T.CylinderGeometry(1, 1, 1, 18);
	const round = new RoundedBoxGeometry(1, 1, 1, 2, 0.15);
	const matte = new T.MeshLambertMaterial();
	const lit = new T.MeshBasicMaterial();
	const packs = new Map<
		T.BufferGeometry,
		Map<T.Material, { matrix: T.Matrix4; color: number }[]>
	>();
	const dummy = new T.Object3D();
	function add(
		g: T.BufferGeometry,
		color: number,
		x: number,
		y: number,
		z: number,
		w: number,
		h: number,
		d: number,
		rx = 0,
		ry = 0,
		rz = 0,
		material: T.Material = matte,
	) {
		dummy.position.set(x, y, z);
		dummy.scale.set(w, h, d);
		dummy.rotation.set(rx, ry, rz);
		dummy.updateMatrix();
		let group = packs.get(g);
		if (!group) {
			group = new Map();
			packs.set(g, group);
		}
		const batch = group.get(material) ?? [];
		batch.push({ matrix: dummy.matrix.clone(), color });
		group.set(material, batch);
	}
	function box(
		color: number,
		x: number,
		y: number,
		z: number,
		w: number,
		h: number,
		d: number,
		rz = 0,
		glow = false,
	) {
		add(boxGeo, color, x, y, z, w, h, d, 0, 0, rz, glow ? lit : matte);
	}
	function oval(
		color: number,
		x: number,
		y: number,
		z: number,
		w: number,
		h: number,
		d: number,
		rz = 0,
		glow = false,
	) {
		add(sphere, color, x, y, z, w, h, d, 0, 0, rz, glow ? lit : matte);
	}
	function drum(
		color: number,
		x: number,
		y: number,
		z: number,
		r: number,
		h: number,
	) {
		add(cylinder, color, x, y, z, r, h, r);
	}
	function soft(
		color: number,
		x: number,
		y: number,
		z: number,
		w: number,
		h: number,
		d: number,
		ry = 0,
	) {
		add(round, color, x, y, z, w, h, d, 0, ry);
	}
	function leg(x: number, y: number, z: number, h: number, r = 0.06) {
		drum(trim, x, y + h / 2, z, r, h);
	}
	function radial() {
		const c = document.createElement("canvas");
		c.width = c.height = 128;
		const ctx = c.getContext("2d") as CanvasRenderingContext2D;
		const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
		g.addColorStop(0, "rgba(255,255,255,1)");
		g.addColorStop(0.3, "rgba(255,255,255,.48)");
		g.addColorStop(1, "rgba(255,255,255,0)");
		ctx.fillStyle = g;
		ctx.fillRect(0, 0, 128, 128);
		return new T.CanvasTexture(c);
	}
	const haze = radial();
	const glare = new T.SpriteMaterial({
		map: haze,
		color: 0xff993a,
		blending: T.AdditiveBlending,
		depthWrite: false,
		opacity: 0.58,
	});
	function glow(x: number, y: number, z: number, size: number) {
		const s = new T.Sprite(glare);
		s.position.set(x, y, z);
		s.scale.setScalar(size);
		scene.add(s);
	}
	const occlusion = new T.MeshBasicMaterial({
		map: haze,
		transparent: true,
		depthWrite: false,
		opacity: 0.8,
	});
	const plane = new T.PlaneGeometry();
	function shadow(x: number, y: number, z: number, w: number, d: number) {
		add(plane, 0x1d0d23, x, y + 0.012, z, w, d, 1, -pi / 2, 0, 0, occlusion);
	}
	// 暮色、云层与天台的晴空随太阳高度过渡。
	const noon = { value: 0 };
	const sky = new T.Mesh(
		new T.SphereGeometry(140, 40, 22),
		new T.ShaderMaterial({
			side: T.BackSide,
			depthWrite: false,
			uniforms: { noon },
			vertexShader:
				"varying vec3 ray; void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
			fragmentShader: `varying vec3 ray; uniform float noon;
 float hash(vec2 p){return fract(sin(dot(p,vec2(73.3,91.1)))*3781.23);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
 void main(){vec3 r=normalize(ray);float h=clamp(r.y*2.,0.,1.);
 vec3 dusk=mix(vec3(1.,.55,.38),vec3(.14,.18,.43),pow(h,.62));
 vec3 day=mix(vec3(.59,.89,1.),vec3(.03,.39,.84),h);
 vec2 p=vec2(r.x+2.*r.z,r.y*1.9)*8.;
 float n=noise(p)*.6+noise(2.3*p)*.26+noise(p*5.)*.12+noise(10.*p)*.06;
 vec3 base=mix(dusk,day,noon);
 base=mix(base,mix(vec3(1.,.73,.64),vec3(1.),noon),smoothstep(.45,.73,n)*.88);
 float sun=max(0.,dot(r,normalize(vec3(-.79,.118,-1.))));
 gl_FragColor=vec4(base+vec3(1.,.8,.42)*(pow(sun,65.)*.52+smoothstep(.9985,.9988,sun)),1.);}`,
		}),
	);
	sky.renderOrder = -1;
	scene.add(sky);
	box(0x30648a, 0, -1.07, 0, 175, 0.1, 170);
	for (let i = 0; i < 680; i++)
		box(
			i % 3 ? 0xffbc79 : 0xb6e1ed,
			rnd() * 110 - 55,
			-1,
			-7 - rnd() * 60,
			0.2 + rnd() * 2,
			0.013,
			0.04,
			0,
			true,
		);
	for (let i = 0; i < 90; i++) {
		const a = i * 0.07;
		const r = 38 + rnd() * 30;
		oval(
			i % 2 ? 0x506882 : 0x37465d,
			Math.cos(a) * r,
			-1.2,
			Math.sin(a) * r,
			5 + rnd() * 7,
			rnd() * 7,
			8,
		);
	}
	for (let i = 0; i < 85; i++) {
		const a = i * 0.077;
		const r = 19 + rnd() * 8;
		const x = Math.cos(a) * r;
		const z = Math.sin(a) * r;
		if (z < 0 && Math.abs(x) < 7) continue;
		const h = 0.8 + rnd() * 2.2;
		box([0xbd7c59, 0xbda390, 0x76909e][i % 3], x, h / 2 - 1, z, 1.9, h, 1.65);
		box(blue, x, h - 0.93, z, 2, 0.17, 1.8);
		for (const u of [-0.45, 0.45])
			box(
				light,
				x + u,
				h - 1.46,
				z + (z < 0 ? 0.84 : -0.84),
				0.29,
				0.35,
				0.04,
				0,
				true,
			);
	}
	// 路面、栅栏、路灯和绣球花。
	box(0x465343, 0, -0.45, 4.6, 16, 0.84, 12);
	box(0x4c454e, 0, -0.014, 5, 3.6, 0.02, 10);
	for (let i = 0; i < 25; i++)
		for (let j = 0; j < 5; j++)
			box(
				[0x90746a, 0x9d8576, 0x876a61, 0xa28a7d][Math.floor(rnd() * 4)],
				(j - 2.5) * 0.61 + (i % 2) * 0.25,
				0.002,
				0.2 + i * 0.405,
				0.595,
				0.025,
				0.392,
			);
	function leaves(x: number, y: number, z: number, r: number) {
		for (let j = 0; j < 12; j++) {
			const a = j * 2.4;
			oval(
				[0x446140, 0x36614d, 0x759041, 0x497044][j % 4],
				x + Math.cos(a) * r * 0.5,
				y + rnd() * r * 0.65,
				z + Math.sin(a) * r * 0.5,
				r * 0.3,
				r * 0.54,
				r * 0.33,
				a,
			);
		}
	}
	function planter(x: number, y: number, z: number, r: number) {
		drum(0xb75937, x, y + r * 0.46, z, r * 0.68, r * 0.92);
		drum(0xd17b4e, x, y + r * 0.89, z, r * 0.74, r * 0.16);
		leaves(x, y + r * 1.23, z, r);
		shadow(x, y, z, r * 2.4, r * 2.4);
	}
	for (const s of [-1, 1]) {
		for (let i = 0; i < 34; i++) {
			const z = 0.4 + rnd() * 9.3;
			const x = s * (1.84 + rnd() * 1.4);
			leaves(x, 0.22, z, 0.56);
			for (let a = 0; a < 3; a++)
				oval(
					[0x8d83cf, 0x9bbae7, 0xefadbe][i % 3],
					x + 0.14 * Math.sin(a * 2),
					0.49 + rnd() * 0.16,
					z + 0.14 * Math.cos(a * 2),
					0.144,
					0.13,
					0.15,
				);
		}
		for (let i = 0; i < 23; i++)
			box(ivory, s * 3, 0.51, i * 0.4, 0.12, 1.04, 0.29);
		for (const y of [0.29, 0.79]) box(wood, s * 2.92, y, 4.5, 0.11, 0.12, 9.2);
		for (const x of [3.7, 5.9, 7.4]) {
			const z = rnd() * 6 + 2;
			leg(x * s, 0, z, 4, 0.21);
			for (let j = 0; j < 45; j++)
				oval(
					[0x244842, 0x3d6449, 0x496e41, 0x6e8d3d][j % 4],
					s * x + rnd() * 4 - 2,
					3.4 + rnd() * 2.5,
					z + rnd() * 3 - 1,
					0.78,
					0.88,
					0.78,
				);
			shadow(x * s, 0, z, 3, 3);
		}
		for (const z of [2, 6.6]) {
			const x = s * 1.84;
			leg(x, 0, z, 1.37, 0.08);
			box(0xffd785, x, 1.44, z, 0.21, 0.32, 0.21, 0, true);
			box(trim, x, 1.63, z, 0.3, 0.07, 0.3);
			glow(x, 1.42, z + 0.1, 1.28);
		}
	}
	leg(-1.62, 0, 5.65, 0.75, 0.07);
	soft(0xb92f23, -1.62, 1.03, 5.65, 0.6, 0.59, 0.53);
	box(0x421d23, -1.62, 1.12, 5.93, 0.43, 0.066, 0.045);
	box(ivory, -1.62, 0.962, 5.93, 0.22, 0.097, 0.042);
	shadow(-1.62, 0.02, 5.65, 1, 1);
	// 房屋前立面和可推开的门。
	const doors: T.Group[] = [];
	for (const s of [-1, 1]) {
		box(0xd29867, s * 3.21, 1.85, 0, 4.58, 3.7, 0.18);
		for (let i = 0; i < 17; i++)
			box(0xac734d, s * 3.22, 0.12 + i * 0.214, 0.102, 4.57, 0.021, 0.025);
		box(trim, s * 0.938, 1.48, 0.11, 0.146, 2.96, 0.29);
		for (const x of [1.89, 4.75, 5.42])
			box(wood, x * s, 1.9, 0.11, 0.18, 3.8, 0.29);
		const x = 3.31 * s;
		box(trim, x, 1.78, 0.134, 2.12, 2.14, 0.155);
		box(0xffbb61, x, 1.78, 0.228, 1.91, 1.9, 0.06, 0, true);
		for (let j = -2; j <= 2; j++)
			box(wood, x + j * 0.46, 1.78, 0.28, 0.055, 1.94, 0.1);
		for (const y of [1.29, 2.07]) box(wood, x, y, 0.29, 1.96, 0.074, 0.1);
		box(wood, x, 0.75, 0.36, 2.27, 0.16, 0.38);
		for (let j = 0; j < 6; j++) leaves(x - 0.87 + j * 0.35, 0.92, 0.45, 0.222);
		glow(x, 1.8, 0.32, 2.5);
		planter(1.38 * s, 0.02, 0.53, 0.41);
		box(trim, 1.41 * s, 2, 0.21, 0.28, 0.55, 0.3);
		box(0xffda86, 1.41 * s, 2, 0.34, 0.236, 0.425, 0.19, 0, true);
		glow(1.41 * s, 2, 0.52, 1.94);
		const hinge = new T.Group();
		hinge.position.set(s * 0.864, 0, 0.04);
		scene.add(hinge);
		doors.push(hinge);
		function panel(
			color: number,
			y: number,
			w: number,
			h: number,
			xOffset = 0,
			z = 0.05,
			lum = false,
		) {
			const m = new T.Mesh(
				boxGeo,
				lum
					? new T.MeshBasicMaterial({ color })
					: new T.MeshLambertMaterial({ color }),
			);
			m.position.set(-s * 0.431 + xOffset, y, z);
			m.scale.set(w, h, 0.085);
			hinge.add(m);
		}
		panel(wood, 1.4, 0.86, 2.8);
		panel(trim, 0.65, 0.69, 1, 0.0, 0.1);
		panel(0xa25931, 0.65, 0.58, 0.88, 0, 0.14);
		panel(light, 1.97, 0.655, 1.26, 0, 0.114, true);
		for (const y of [1.71, 2.16]) panel(wood, y, 0.66, 0.054, 0, 0.17);
		panel(wood, 1.99, 0.045, 1.3, 0, 0.17);
		panel(0xe8ac4c, 1.26, 0.071, 0.23, -s * 0.3, 0.2);
	}
	box(trim, 0, 3.2, 0, 2.01, 0.8, 0.22);
	for (const y of [2.86, 3.45, 3.71]) box(wood, 0, y, 0.14, 11.35, 0.15, 0.41);
	for (let i = -26; i <= 26; i++)
		add(
			boxGeo,
			i % 2 ? blue : 0x45516a,
			i * 0.221,
			3.52,
			0.72,
			0.228,
			0.15,
			1.65,
			0.29,
		);
	// 正门上方的小阁楼
	for (let i = -14; i <= 14; i++) {
		const h = 1.91 - Math.abs(i) * 0.125;
		box(wood, i * 0.2, 3.71 + h / 2, 0.01, 0.203, h, 0.25);
	}
	for (const s of [-1, 1])
		box(blue, 1.56 * s, 4.72, 0, 3.98, 0.22, 2.27, -s * 0.557);
	box(trim, 0, 4.46, 0.2, 1.84, 1.36, 0.2);
	box(light, 0, 4.45, 0.31, 1.6, 1.12, 0.07, 0, true);
	for (const x of [-0.51, 0, 0.51]) box(wood, x, 4.46, 0.38, 0.055, 1.19, 0.08);
	box(wood, 0, 4.4, 0.39, 1.69, 0.054, 0.08);
	box(oak, 0, 3.9, 0.52, 2, 0.14, 0.93);
	glow(0, 4.4, 0.6, 1.91);
	for (let i = 0; i <= 36; i++) {
		const x = (i - 18) * 0.29;
		const y = 3.4 - 0.42 * Math.abs(Math.sin(x * 1.17));
		box(trim, x, y, 1.19, 0.297, 0.019, 0.019);
		if (i % 2 === 0) {
			oval(light, x, y - 0.07, 1.19, 0.047, 0.074, 0.047, 0, true);
			glow(x, y - 0.08, 1.2, 0.43);
		}
	}

	// 客厅、海景窗与木梁
	box(wood, 0, -0.11, -3.75, 11, 0.17, 7.5);
	for (let i = 0; i < 30; i++)
		box(
			[0xbe794b, 0xc68457, 0xb67446][i % 3],
			0,
			-0.024,
			-0.125 - i * 0.25,
			11,
			0.048,
			0.246,
		);
	for (const s of [-1, 1]) {
		box(ivory, 5.5 * s, 1.85, -3.75, 0.15, 3.7, 7.5);
		for (let i = 0; i < 5; i++)
			box(wood, s * 5.38, 1.8, -i * 1.84, 0.18, 3.6, 0.16);
		box(wood, 5.35 * s, 0.21, -3.75, 0.15, 0.42, 7.5);
	}
	box(ivory, 1.42, 1.85, -7.5, 8.16, 3.7, 0.18);
	for (const y of [0.36, 3.35]) box(ivory, -3.56, y, -7.5, 3.89, 0.74, 0.18);
	for (let i = 0; i < 6; i++)
		box(wood, -5.45 + i * 0.754, 1.85, -7.4, 0.08, 3.7, 0.14);
	for (const y of [0.72, 1.92, 3.0])
		box(wood, -3.55, y, -7.36, 3.82, 0.09, 0.22);
	for (const x of [-5.14, -2])
		for (let i = -3; i < 4; i++)
			oval(
				0x337476,
				x + i * 0.092,
				1.87,
				-7.19 + 0.054 * (i % 2),
				0.086,
				1.52,
				0.12,
			);
	box(ivory, -1.1, 3.55, -3.75, 8.8, 0.26, 7.5);
	for (let i = 0; i < 6; i++)
		box(wood, -1.1, 3.36, -0.4 - i * 1.29, 8.8, 0.16, 0.21);
	// 沙发
	shadow(-3.57, 0, -4.76, 4.6, 2.2);
	for (const x of [-4.75, -2.41])
		for (const z of [-5.17, -4.35]) leg(x, 0, z, 0.27);
	soft(0x246266, -3.57, 0.33, -4.76, 3, 0.39, 1.19);
	for (let i = -1; i <= 1; i++) {
		const x = -3.57 + i * 0.88;
		soft(0x4e9492, x, 0.61, -4.64, 0.89, 0.27, 0.93);
		soft(0x367e7e, x, 1, -5.18, 0.89, 1, 0.32);
		if (i)
			add(
				round,
				i < 0 ? 0xffbf4a : 0xec784c,
				x,
				0.991,
				-4.93,
				0.62,
				0.64,
				0.25,
				-0.2,
				0,
				-i * 0.23,
			);
	}
	for (const x of [-5, -2.14]) soft(0x296766, x, 0.64, -4.74, 0.29, 0.73, 1.24);
	oval(0x973d32, -2.95, 0.012, -3.3, 2.24, 0.012, 1.27);
	oval(0xffc270, -2.95, 0.02, -3.3, 2.09, 0.011, 1.16);
	oval(0xd56845, -2.95, 0.03, -3.3, 2, 0.01, 1.08);
	const table = -3.62;
	shadow(table, 0.04, -3.13, 2.6, 1.26);
	for (const x of [-4.3, -2.94])
		for (const z of [-3.37, -2.89]) leg(x, 0.035, z, 0.47);
	soft(oak, table, 0.53, -3.13, 1.85, 0.13, 0.83);
	soft(ink, -4.15, 0.739, -3.19, 0.39, 0.28, 0.2);
	soft(ink, -4.21, 0.89, -3.19, 0.14, 0.07, 0.15);
	for (let i = 0; i < 3; i++)
		add(
			cylinder,
			[walnut, ink, blue][i],
			-4.13,
			0.739,
			-3.07 + i * 0.06,
			0.119 - i * 0.016,
			0.064,
			0.119 - i * 0.016,
			pi / 2,
		);
	soft(ink, -3.49, 0.62, -3, 0.198, 0.041, 0.343, 0.24);
	soft(0x739db4, -3.49, 0.646, -3, 0.17, 0.012, 0.31, 0.24);
	drum(ivory, -2.99, 0.714, -3.26, 0.115, 0.24);
	drum(walnut, -2.99, 0.837, -3.26, 0.102, 0.012);
	function lamp(x: number, y: number, z: number) {
		leg(x, 0, z, y);
		drum(trim, x, 0.05, z, 0.24, 0.1);
		add(
			new T.CylinderGeometry(0.22, 0.41, 0.46, 22),
			0xffcc73,
			x,
			y,
			z,
			1,
			1,
			1,
			0,
			0,
			0,
			lit,
		);
		glow(x, y - 0.14, z + 0.14, 1.81);
	}
	lamp(-4.9, 1.85, -3.8);
	planter(-4.6, 0, -6.5, 0.71);
	// 工作台、书与相片
	const books = [0x913636, 0xe69e42, 0x30576d, 0x778250, ivory];
	for (const x of [-1.49, 0.47])
		for (const z of [-7.1, -6.32]) leg(x, 0, z, 0.84);
	box(oak, -0.51, 0.84, -6.71, 2.29, 0.12, 1.13);
	shadow(-0.51, 0, -6.71, 3, 1.7);
	box(ink, -0.59, 1.16, -6.99, 0.11, 0.49, 0.12);
	soft(ink, -0.59, 1.57, -6.96, 1.47, 0.87, 0.118);
	box(0x273c53, -0.59, 1.57, -6.894, 1.37, 0.77, 0.021, 0, true);
	for (let i = 0; i < 11; i++)
		box(
			i % 3 ? 0x94dbdf : 0xffbc77,
			-0.97 + 0.136 * (i % 2),
			1.86 - i * 0.056,
			-6.876,
			0.18 + rnd() * 0.45,
			0.019,
			0.012,
			0,
			true,
		);
	soft(ink, -0.6, 0.93, -6.42, 0.89, 0.07, 0.289);
	for (let i = 0; i < 13; i++)
		for (let j = 0; j < 4; j++)
			box(
				ivory,
				-0.98 + i * 0.063,
				0.974,
				-6.52 + j * 0.063,
				0.052,
				0.03,
				0.05,
			);
	planter(0.34, 0.91, -6.79, 0.28);
	box(trim, -0.59, 2.62, -7.36, 1.86, 0.97, 0.095);
	box(0x84b4bb, -0.59, 2.62, -7.3, 1.77, 0.89, 0.035);
	for (const [u, v, r, h] of [
		[-0.55, 0.13, 0.235, 0.14],
		[-0.45, 0.015, 0.085, 0.16],
		[-0.32, -0.16, 0.11, 0.175],
		[0.04, 0.03, 0.14, 0.18],
		[0.254, 0.173, 0.32, 0.12],
		[0.38, 0.04, 0.14, 0.135],
		[0.58, -0.215, 0.115, 0.074],
	]) {
		oval(0xe9c68a, -0.59 + u, 2.62 + v, -7.27, r, h, 0.019, -0.18);
		oval(0xff572f, -0.6 + u, 2.64 + v, -7.242, 0.022, 0.022, 0.012);
	}
	for (let i = 0; i < 20; i++) {
		box(
			0x94422f,
			-1.24 + i * 0.066,
			2.62 + 0.105 * Math.sin(i * 0.48),
			-7.22,
			0.035,
			0.012,
			0.008,
		);
	}
	for (const x of [0.79, 1.93]) box(wood, x, 1.5, -7, 0.093, 3, 0.71);
	for (let j = 0; j < 5; j++) {
		box(oak, 1.36, 0.12 + j * 0.55, -7, 1.2, 0.065, 0.7);
		for (let i = 0; i < 8; i++) {
			const h = 0.28 + rnd() * 0.215;
			const x = 0.916 + i * 0.127;
			const y = 0.16 + j * 0.55;
			box(books[Math.floor(rnd() * 5)], x, y + h / 2, -6.95, 0.118, h, 0.44);
			box(light, x, y + 0.085, -6.72, 0.12, 0.018, 0.017);
		}
	}
	box(oak, 1.36, 2.88, -7, 1.26, 0.084, 0.76);
	planter(1.32, 2.92, -7, 0.21);
	box(wood, 2.67, 0.438, -6.89, 1.36, 0.82, 0.91);
	soft(ink, 2.665, 1.46, -7.12, 1.25, 0.825, 0.14);
	box(blue, 2.665, 1.46, -7.04, 1.17, 0.75, 0.03);
	for (let i = 0; i < 28; i++)
		oval(
			ivory,
			2.15 + rnd(),
			1.18 + rnd() * 0.56,
			-7.01,
			0.011,
			0.011,
			0.011,
			0,
			true,
		);
	oval(light, 2.8, 1.58, -7, 0.14, 0.14, 0.02, 0, true);
	soft(0xc14829, 2.98, 0.912, -6.63, 0.39, 0.12, 0.31);
	drum(ink, 2.38, 0.887, -6.75, 0.276, 0.073);
	drum(0xdca249, 2.38, 0.939, -6.75, 0.086, 0.035);
	for (let i = 0; i < 3; i++) {
		const x = 1.1 + i * 0.88;
		box(wood, x, 2.05, -0.14, 0.73, 0.96, 0.11);
		box(ivory, x, 2.05, -0.21, 0.64, 0.87, 0.05);
		box(books[i], x, 2.12, -0.245, 0.535, 0.592, 0.025);
		oval(light, x, 2.22, -0.27, 0.13, 0.13, 0.015);
	}
	// 楼梯沿右墙通到露台，平台留出转身空间
	for (let i = 0; i < 16; i++) {
		const h = ((i + 1) * 3.7) / 16;
		const z = -2.125 - i * 0.25;
		box(wood, 4.39, h / 2, z, 2.18, h, 0.25);
		box(oak, 4.39, h - 0.035, z, 2.19, 0.07, 0.26);
		leg(3.35, h, z, 0.89, 0.034);
	}
	add(boxGeo, trim, 3.35, 2.86, -4, 0.11, 0.105, 5.49, 0.746);
	box(wood, 4.39, 1.85, -6.75, 2.18, 3.7, 1.5);
	box(oak, -1.1, 3.69, -3.75, 8.8, 0.02, 7.5);
	for (let i = 0; i < 25; i++)
		box(wood, -1.1, 3.704, -0.15 - i * 0.3, 8.8, 0.01, 0.014);
	for (let i = 0; i < 23; i++) leg(-5.45 + i * 0.49, 3.7, -7.45, 1, 0.026);
	box(ink, 0, 4.7, -7.45, 11, 0.065, 0.09);
	for (const x of [-5.4, 5.4]) {
		for (let i = 0; i < 16; i++) leg(x, 3.7, -i * 0.49, 1, 0.026);
		box(ink, x, 4.7, -3.75, 0.09, 0.065, 7.5);
	}
	for (let i = 0; i < 5; i++) planter(-5, 3.71, -6.8 + i * 1.14, 0.5);
	leg(-3, 3.7, -4, 2.78);
	drum(ivory, -3, 4.44, -4, 0.82, 0.13);
	drum(0xff781b, -2.38, 4.66, -4, 0.09, 0.32);
	for (let i = 0; i < 12; i++)
		add(
			new T.CylinderGeometry(
				0.04,
				1.79,
				0.68,
				1,
				1,
				true,
				(i * pi) / 6,
				pi / 6,
			),
			i % 2 ? ivory : 0xd64f3e,
			-3,
			6.43,
			-4,
			1,
			1,
			1,
		);
	matte.side = T.DoubleSide;
	for (const [geo, groups] of packs)
		for (const [mat, batch] of groups) {
			const inst = new T.InstancedMesh(geo, mat, batch.length);
			batch.forEach(({ matrix, color }, i) => {
				inst.setMatrixAt(i, matrix);
				inst.setColorAt(i, new T.Color(color));
			});
			scene.add(inst);
		}
	const sun = new T.DirectionalLight(0xffd7a7, 1.75);
	sun.position.set(-5, 7, 4);
	scene.add(new T.HemisphereLight(0xffede1, 0xc09798, 1.65), sun);
	function bulb(x: number, y: number, z: number, p: number) {
		const l = new T.PointLight(0xffb357, p, 6, 1.5);
		l.position.set(x, y, z);
		scene.add(l);
		return l;
	}
	bulb(0, 2, 1.48, 6);
	bulb(-0.62, 2.31, -5.68, 4);
	return { sky, noon, doors, haze, light: bulb(-4.47, 1.77, -3.59, 7) };
}
