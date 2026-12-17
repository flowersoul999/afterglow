import * as T from "three";

// 模型朝本地 +Z，髋、肩、踝、耳根和尾根都有独立关节。
export function companion(cat: boolean) {
	const root = new T.Group();
	const body = new T.Group();
	root.add(body);
	const gold = cat ? 0xeee8df : 0xe9ab5b;
	const cream = cat ? 0xfffaf3 : 0xffdb98;
	const dark = cat ? 0x5b5152 : 0xb7652e;
	const materials = new Map<number, T.MeshStandardMaterial>();
	const sphere = new T.SphereGeometry(1, 20, 14);
	function bone(parent: T.Object3D, x: number, y: number, z: number) {
		const g = new T.Group();
		g.position.set(x, y, z);
		parent.add(g);
		return g;
	}
	// 用连续曲面表现蓬松毛领，顶点颜色控制背部、腹部和毛尖的明暗。
	function fleece(amount: number, ruff: boolean) {
		const g = new T.SphereGeometry(1, 48, 32);
		const p = g.attributes.position;
		const colors: number[] = [];
		for (let i = 0; i < p.count; i++) {
			const x = p.getX(i);
			const y = p.getY(i);
			const z = p.getZ(i);
			const a = Math.atan2(x, z);
			const tuft =
				(0.5 + 0.5 * Math.cos(17 * a + 2 * y + Math.sin(a * 6))) ** 2;
			const wave =
				Math.cos(a * 9 + y * 3) * 0.38 + Math.sin(a * 4 + y * 5) * 0.15;
			const band = Math.max(0, 1 - y * y);
			const k = amount * band;
			const f = 1 + k * (0.21 + wave * 0.45 + tuft * 0.18);
			p.setXYZ(i, x * f, y - k * (0.08 + tuft * (ruff ? 0.81 : 0.16)), z * f);
			const v =
				0.84 +
				y * 0.15 +
				0.04 * tuft +
				0.038 * Math.sin(46 * a + y * 11) * band;
			colors.push(v, v, v);
		}
		g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
		g.computeVertexNormals();
		return g;
	}
	const coats = new Map<number, T.BufferGeometry>();
	const fleeceMats = new Map<number, T.MeshStandardMaterial>();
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
		const mesh = new T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>(
			sphere,
			mat,
		);
		mesh.position.set(x, y, z);
		mesh.scale.set(w, h, d);
		parent.add(mesh);
		if (fuzz) {
			let geometry = coats.get(fuzz);
			if (!geometry) {
				geometry = fleece(fuzz, fuzz >= 0.19);
				coats.set(fuzz, geometry);
			}
			let wool = fleeceMats.get(hex);
			if (!wool) {
				wool = new T.MeshStandardMaterial({
					color: hex,
					roughness: 1,
					vertexColors: true,
				});
				fleeceMats.set(hex, wool);
			}
			mesh.geometry = geometry;
			mesh.material = wool;
		}
		return mesh;
	}
	shape(body, gold, 0, 0, -0.02, 0.184, 0.199, 0.414, 0.13);
	shape(body, gold, 0, -0.005, -0.292, 0.187, 0.184, 0.199, 0.14);
	shape(body, gold, 0, 0.04, 0.257, 0.198, 0.231, 0.227, 0.19);
	const mane = shape(body, cream, 0, 0.082, 0.331, 0.182, 0.257, 0.16, 0.24);
	mane.rotation.x = 0.29;
	const head = bone(body, 0, 0.273, 0.392);
	head.scale.setScalar(cat ? 1.24 : 1.045);
	shape(head, gold, 0, 0.03, 0.01, 0.182, 0.161, 0.18, 0.105);
	shape(head, cream, 0, -0.06, 0.05, 0.169, 0.088, 0.146, 0.12);
	const eyes: T.Group[] = [];
	const ears: T.Group[] = [];
	for (const s of [-1, 1]) {
		const ear = bone(
			head,
			s * (cat ? 0.121 : 0.146),
			cat ? 0.116 : 0.078,
			0.005,
		);
		ears.push(ear);
		if (cat) {
			const triangle = new T.ConeGeometry(0.087, 0.208, 16);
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
				s * 0.043,
				-0.091,
				-0.015,
				0.069,
				0.147,
				0.096,
				0.17,
			).rotation.z = s * 0.165;
			shape(
				head,
				0xf4c97d,
				s * 0.08,
				0.079,
				0.148,
				0.035,
				0.016,
				0.014,
			).rotation.z = -s * 0.22;
		}
		const eye = bone(head, s * 0.078, 0.044, cat ? 0.178 : 0.157);
		eyes.push(eye);
		shape(eye, 0x241713, 0, 0, 0, 0.031, 0.032, 0.023);
		if (cat) shape(eye, 0x6ab9f3, 0, 0, 0.009, 0.03, 0.03, 0.017);
		shape(eye, 0x130f13, 0, 0, 0.017, 0.015, 0.023, 0.012);
		shape(eye, 0xfdf7ef, -0.008, 0.01, 0.028, 0.008, 0.008, 0.005);
	}
	if (cat) shape(head, cream, 0, 0.047, 0.171, 0.032, 0.085, 0.024);
	const nose = cat ? 0.208 : 0.302;
	if (!cat) {
		shape(head, 0x392324, 0, -0.07, 0.218, 0.087, 0.048, 0.09);
		shape(head, cream, 0, -0.094, 0.21, 0.072, 0.027, 0.08);
	}
	const tongue = shape(head, 0xc66263, 0, -0.111, 0.269, 0.039, 0.043, 0.025);
	tongue.visible = !cat;
	for (const s of [-1, 1])
		shape(
			head,
			cream,
			s * 0.036,
			-0.032,
			nose - 0.069,
			0.059,
			0.053,
			cat ? 0.061 : 0.103,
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
	if (!cat) {
		shape(head, gold, 0, 0.009, 0.194, 0.076, 0.059, 0.096, 0.041);
		for (const s of [-1, 1]) {
			shape(head, 0x261921, s * 0.021, -0.009, 0.331, 0.01, 0.006, 0.005);
			for (let j = 0; j < 3; j++)
				shape(
					head,
					0x99633e,
					s * (0.044 + j * 0.011),
					-0.034 + 0.006 * (j % 2),
					0.342 - 0.004 * j,
					0.003,
					0.003,
					0.003,
				);
		}
	} else
		for (const s of [-1, 1])
			for (let j = 0; j < 3; j++) {
				const path = new T.QuadraticBezierCurve3(
					new T.Vector3(s * 0.055, -0.038, 0.199),
					new T.Vector3(s * 0.162, -0.022 + j * 0.019, 0.211),
					new T.Vector3(s * 0.255, -0.059 + j * 0.038, 0.172),
				);
				head.add(
					new T.Mesh(
						new T.TubeGeometry(path, 7, 0.0018, 4),
						new T.MeshBasicMaterial({ color: 0xfff2d3 }),
					),
				);
			}
	const collar = shape(body, 0x8e2521, 0, 0.164, 0.346, 0.212, 0.037, 0.182);
	collar.rotation.x = 0.28;
	shape(body, 0xffbc51, 0, 0.108, 0.524, 0.027, 0.033, 0.008);
	const tail = bone(body, 0, 0.065, -0.415);
	const plume = new T.TubeGeometry(
		new T.CatmullRomCurve3([
			new T.Vector3(0, 0, 0),
			new T.Vector3(0, -0.05, -0.166),
			new T.Vector3(0.024, -0.04, -0.34),
			new T.Vector3(0.062, 0.06, -0.526),
		]),
		28,
		0.069,
		16,
	);
	const vertices = plume.attributes.position;
	for (let i = 0; i <= 28; i++) {
		const t = i / 28;
		const mid = plume.parameters.path.getPointAt(t);
		const width = (0.62 + 0.58 * Math.sin(Math.PI * t)) * (1 - t ** 5);
		for (let j = 0; j <= 16; j++) {
			const n = i * 17 + j;
			vertices.setXYZ(
				n,
				mid.x + (vertices.getX(n) - mid.x) * width,
				mid.y + (vertices.getY(n) - mid.y) * width * 1.38,
				mid.z + (vertices.getZ(n) - mid.z) * width,
			);
		}
	}
	plume.computeVertexNormals();
	tail.add(
		new T.Mesh(plume, new T.MeshStandardMaterial({ color: cat ? dark : gold })),
	);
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
			shape(knee, cream, 0, -0.074, 0, 0.049, 0.123, 0.051, 0.065);
			shape(paw, cream, 0, -0.013, 0.024, 0.056, 0.042, 0.072);
			for (const toe of [-1, 0, 1])
				shape(paw, cream, 0.026 * toe, -0.023, 0.077, 0.022, 0.026, 0.031);
			legs.push({ hip, knee, paw, front, side: s });
		}
	const shadow = new T.Mesh(
		new T.PlaneGeometry(0.98, 1.69),
		new T.ShaderMaterial({
			transparent: true,
			depthWrite: false,
			vertexShader:
				"varying vec2 v; void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
			fragmentShader:
				"varying vec2 v;void main(){gl_FragColor=vec4(.055,.025,.018,.71*(1.-smoothstep(.105,.5,distance(v,vec2(.5)))));}",
		}),
	);
	shadow.rotation.x = -Math.PI / 2;
	shadow.position.y = 0.009;
	root.add(shadow);
	const scale = cat ? 0.68 : 1.12;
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
			-0.065 + 0.054 * Math.sin(stride * 6.28) * walk - 0.17 * react;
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
