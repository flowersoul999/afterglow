import * as T from "three";

// 模型朝本地 +Z，髋、肩、踝、耳根和尾根都有独立关节。
export function companion(cat: boolean) {
	const root = new T.Group();
	const body = new T.Group();
	root.add(body);
	const gold = cat ? 0xeee8df : 0xdb8c38;
	const cream = cat ? 0xfffaf3 : 0xffce84;
	const dark = cat ? 0x685751 : 0xb45d20;
	const materials = new Map<number, T.MeshStandardMaterial>();
	const sphere = new T.SphereGeometry(1, 20, 14);
	function bone(parent: T.Object3D, x: number, y: number, z: number) {
		const g = new T.Group();
		g.position.set(x, y, z);
		parent.add(g);
		return g;
	}
	let seed = 1023;
	function rand() {
		seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
		return seed / 4294967296;
	}
	// 用渐细的毛束打破轮廓，每一束固定在局部网格上，随骨骼运动。
	function coat(m: T.Mesh, length: number, count: number) {
		const pos: number[] = [];
		const colors: number[] = [];
		const normals: number[] = [];
		const color = (m.material as T.MeshStandardMaterial).color;
		for (let i = 0; i < count; i++) {
			const y = rand() * 2 - 1;
			const r = Math.sqrt(1 - y * y);
			const a = rand() * Math.PI * 2;
			const x = r * Math.cos(a);
			const z = r * Math.sin(a);
			const k = 0.55 + rand() * 0.55;
			const w = 0.02 + rand() * 0.044;
			const b = 0.61 + rand() * 0.54;
			const l = length * k;
			pos.push(
				x - z * w,
				y,
				z + x * w,
				x + z * w,
				y,
				z - x * w,
				x * (1 + l) + l * 0.13 * Math.sin(y * 13),
				y * (1 + l) - l * 0.74,
				z * (1 + l) - l * 0.27,
			);
			for (let j = 0; j < 3; j++) {
				const t = b * (j === 2 ? 1.29 : 1);
				colors.push(color.r * t, color.g * t, color.b * t);
				normals.push(x, y, z);
			}
		}
		const geo = new T.BufferGeometry();
		geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
		geo.setAttribute("normal", new T.Float32BufferAttribute(normals, 3));
		geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
		m.add(new T.Mesh(geo, hair));
	}
	const hair = new T.MeshLambertMaterial({
		vertexColors: true,
		side: T.DoubleSide,
	});
	function shape(
		parent: T.Object3D,
		hex: number,
		x: number,
		y: number,
		z: number,
		w: number,
		h: number,
		d: number,
		fuzz = 0,
	) {
		let mat = materials.get(hex);
		if (!mat) {
			mat = new T.MeshStandardMaterial({
				color: hex,
				roughness: hex === 0x241713 ? 0.27 : 0.88,
			});
			materials.set(hex, mat);
		}
		const mesh = new T.Mesh(sphere, mat);
		mesh.position.set(x, y, z);
		mesh.scale.set(w, h, d);
		parent.add(mesh);
		if (fuzz) coat(mesh, fuzz, Math.round(360 + 7000 * w * h));
		return mesh;
	}
	shape(body, gold, 0, 0, -0.02, 0.184, 0.199, 0.414, 0.13);
	shape(body, gold, 0, -0.005, -0.292, 0.187, 0.184, 0.199, 0.14);
	shape(body, gold, 0, 0.04, 0.257, 0.198, 0.231, 0.227, 0.19);
	const mane = shape(body, cream, 0, 0.082, 0.331, 0.182, 0.257, 0.16, 0.24);
	mane.rotation.x = 0.29;
	const head = bone(body, 0, 0.254, 0.37);
	shape(head, gold, 0, 0.03, 0.01, 0.168, 0.167, 0.181, 0.105);
	shape(head, cream, 0, -0.06, 0.05, 0.169, 0.102, 0.15, 0.12);
	const eyes: T.Group[] = [];
	const ears: T.Group[] = [];
	for (const s of [-1, 1]) {
		const ear = bone(head, s * 0.134, 0.109, 0.005);
		ears.push(ear);
		if (cat) {
			const triangle = new T.ConeGeometry(0.084, 0.18, 16);
			const outer = new T.Mesh(
				triangle,
				new T.MeshStandardMaterial({ color: dark }),
			);
			outer.scale.z = 0.55;
			outer.position.y = 0.053;
			ear.add(outer);
			ear.rotation.z = -s * 0.26;
			shape(ear, 0xc18b83, 0, 0.042, 0.038, 0.039, 0.063, 0.009);
			shape(
				head,
				dark,
				s * 0.078,
				0.058,
				0.137,
				0.08,
				0.095,
				0.047,
				0.07,
			).rotation.z = s * 0.3;
		} else {
			shape(
				ear,
				dark,
				s * 0.036,
				-0.105,
				-0.015,
				0.062,
				0.152,
				0.093,
				0.17,
			).rotation.z = -s * 0.12;
			shape(head, cream, s * 0.076, 0.089, 0.148, 0.042, 0.014, 0.019);
		}
		const eye = bone(head, s * 0.078, 0.044, cat ? 0.178 : 0.157);
		eyes.push(eye);
		shape(eye, 0x241713, 0, 0, 0, 0.027, 0.029, 0.021);
		if (cat) shape(eye, 0x5997ca, 0, 0, 0.009, 0.025, 0.025, 0.017);
		shape(eye, 0x130f13, 0, 0, 0.017, 0.015, 0.023, 0.012);
		shape(eye, 0xfdf7ef, -0.008, 0.01, 0.028, 0.006, 0.006, 0.004);
	}
	if (cat) shape(head, cream, 0, 0.047, 0.171, 0.032, 0.085, 0.024);
	const nose = cat ? 0.196 : 0.267;
	if (!cat) {
		shape(head, 0x392324, 0, -0.07, 0.194, 0.084, 0.05, 0.085);
		shape(head, cream, 0, -0.094, 0.183, 0.072, 0.027, 0.072);
	}
	const tongue = shape(head, 0xc66263, 0, -0.107, 0.239, 0.04, 0.043, 0.025);
	tongue.visible = !cat;
	for (const s of [-1, 1])
		shape(
			head,
			cream,
			s * 0.036,
			-0.032,
			nose - 0.062,
			0.059,
			0.053,
			cat ? 0.061 : 0.093,
			0.04,
		);
	shape(
		head,
		cat ? 0xcb827c : 0x241713,
		0,
		-0.006,
		nose,
		cat ? 0.021 : 0.045,
		cat ? 0.014 : 0.029,
		0.024,
	);
	const collar = shape(body, 0x8a362d, 0, 0.173, 0.335, 0.193, 0.033, 0.163);
	collar.rotation.x = 0.28;
	shape(body, 0xffbc51, 0, 0.106, 0.519, 0.027, 0.033, 0.008);
	const tail = bone(body, 0, 0.065, -0.415);
	let tip = tail;
	for (let i = 0; i < 7; i++) {
		tip = bone(tip, 0, 0, i ? -0.067 : 0);
		tip.rotation.x = 0.12;
		shape(
			tip,
			cat ? dark : i > 4 ? cream : gold,
			0,
			-0.02,
			-0.038,
			0.054 - i * 0.003,
			0.081 - i * 0.004,
			0.086,
			0.32,
		);
	}
	const legs: {
		hip: T.Group;
		knee: T.Group;
		paw: T.Group;
		front: number;
		side: number;
	}[] = [];
	for (const s of [-1, 1])
		for (const front of [-1, 1]) {
			const hip = bone(body, s * 0.104, -0.024, front * 0.281);
			const knee = bone(hip, 0, -0.195, 0);
			const paw = bone(knee, 0, -0.195, 0);
			shape(
				hip,
				gold,
				0,
				-0.071,
				0,
				0.073,
				0.145,
				front === 1 ? 0.064 : 0.092,
				0.11,
			);
			shape(knee, cream, 0, -0.074, 0, 0.041, 0.119, 0.043, 0.065);
			shape(paw, cream, 0, -0.013, 0.024, 0.051, 0.042, 0.071);
			legs.push({ hip, knee, paw, front, side: s });
		}
	const shadow = new T.Mesh(
		new T.PlaneGeometry(0.86, 1.44),
		new T.ShaderMaterial({
			transparent: true,
			depthWrite: false,
			vertexShader:
				"varying vec2 v; void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
			fragmentShader:
				"varying vec2 v;void main(){gl_FragColor=vec4(.055,.025,.018,.56*(1.-smoothstep(.04,.5,distance(v,vec2(.5)))));}",
		}),
	);
	shadow.rotation.x = -Math.PI / 2;
	shadow.position.y = 0.009;
	root.add(shadow);
	const scale = cat ? 0.54 : 1.1;
	root.scale.setScalar(scale);
	let stride = 0;
	let pace = 0;
	function animate(
		time: number,
		dt: number,
		travel: number,
		rest: number,
		look: number,
		react: number,
	) {
		stride += travel / (scale * 0.598);
		pace = T.MathUtils.damp(
			pace,
			Math.min(1, (Math.abs(travel) / Math.max(dt, 0.001)) * 1.45),
			14,
			dt,
		);
		const walk = pace * (1 - rest);
		body.position.y =
			0.424 +
			Math.sin(time * 2.8) * 0.004 +
			Math.cos(stride * 4 * Math.PI) * 0.009 * walk -
			0.212 * rest;
		body.rotation.z = 0.027 * Math.sin(stride * Math.PI * 2) * walk;
		head.rotation.y = look + 0.057 * Math.sin(time * 1.6);
		head.rotation.x =
			-0.13 + 0.054 * Math.sin(stride * 6.28) * walk - 0.17 * react;
		head.rotation.z = 0.045 * Math.sin(time * 1.9) + react * 0.22;
		tongue.scale.y = 0.038 + 0.008 * Math.sin(time * 6);
		for (const eye of eyes)
			eye.scale.y = (time + (cat ? 2 : 0)) % 4.72 < 0.105 ? 0.1 : 1;
		for (const ear of ears)
			ear.rotation.x =
				0.12 + walk * 0.35 * Math.sin(stride * 12.56) + 0.18 * react;
		tail.rotation.y =
			(cat ? 0.46 : 0.86) *
			Math.sin(time * (cat ? 2 : 5.7)) *
			(1 - rest * 0.58);
		tail.rotation.x =
			(cat ? 0.66 : 0.04) - rest * 0.73 + 0.11 * Math.sin(3 * time);
		for (const { hip, knee, paw, side, front } of legs) {
			// 支撑期脚掌相对于地面保持固定，摆动期抬脚；由两段等长肢体反解关节角度。
			const phase = T.MathUtils.euclideanModulo(
				stride + (side * front > 0 ? 0.5 : 0) + (front < 0 ? 0.07 : 0),
				1,
			);
			const swing = Math.max(0, (phase - 0.57) / 0.43);
			const lift = Math.sin(swing * Math.PI) * 0.103 * walk;
			const dz =
				walk *
					(phase < 0.57
						? 0.17 - phase * 0.598
						: -0.171 + 0.341 * swing * swing * (3 - 2 * swing)) +
				rest * front * 0.197;
			const dy = Math.max(0.09, body.position.y - 0.079 - lift);
			const angle = Math.acos(Math.min(1, Math.hypot(dy, dz) / 0.39)) * front;
			hip.rotation.x = angle - Math.atan2(dz, dy);
			knee.rotation.x = -2 * angle;
			paw.rotation.x = -(hip.rotation.x + knee.rotation.x);
		}
	}
	return { root, animate };
}
