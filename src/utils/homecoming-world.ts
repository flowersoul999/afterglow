import * as T from "three";
import { buildHouse } from "./homecoming-house";
import { companion } from "./homecoming-pets";

const { clamp, damp, smoothstep } = T.MathUtils;
const furniture = [
	[-5.2, -1.73, -5.65, -3.91],
	[-4.78, -2.46, -3.82, -2.46],
	[-5.2, -4.5, -4.2, -3.44],
	[-1.94, 3.42, -7.5, -5.9],
	[-5.2, -3.95, -7.3, -5.86],
];
export function createWorld(
	root: HTMLElement,
	canvas: HTMLCanvasElement,
	reduce: boolean,
) {
	const renderer = new T.WebGLRenderer({
		canvas,
		antialias: true,
		powerPreference: "high-performance",
	});
	renderer.shadowMap.enabled = true;
	renderer.shadowMap.type = T.PCFShadowMap;
	renderer.shadowMap.autoUpdate = false;
	renderer.shadowMap.needsUpdate = true;
	const scene = new T.Scene();
	const cam = new T.PerspectiveCamera(64, 1, 0.045, 170);
	const house = buildHouse(scene);
	const dog = companion(false);
	const cat = companion(true);
	scene.add(dog.root, cat.root);
	const spots = Array.from(
		root.querySelectorAll<HTMLElement>("[data-point]"),
		(el) => {
			const [x, y, z, zone] = String(el.dataset.point).split(",").map(Number);
			return { el, point: new T.Vector3(x, y, z), zone };
		},
	);
	function resize() {
		const w = canvas.clientWidth || innerWidth;
		const h = canvas.clientHeight || innerHeight;
		renderer.setPixelRatio(
			Math.min(devicePixelRatio, Math.sqrt(1600000 / (w * h))),
		);
		renderer.setSize(w, h, false);
		cam.aspect = w / h;
		cam.updateProjectionMatrix();
	}
	resize();
	let x = 0;
	let z = 9.65;
	let yaw = 0;
	let pitch = 0.004;
	let upper = false;
	let time = 0;
	let steps = 0;
	let turn = false;
	let catX = -4.24;
	let catYaw = 1.57;
	let door = 0;
	let rest = 0;
	const keys = new Set<string>();
	function look(dx: number, dy: number) {
		yaw -= dx;
		pitch = clamp(pitch - dy, -1.24, 1.1);
	}
	// 楼梯只有底端与顶端可出入。沿两个轴分别碰撞，斜向移动时可贴墙滑动。
	function move(a: number, b: number) {
		if (b > 9.87 || b < -7.06 || Math.abs(a) > 5.08) return;
		if (upper) {
			if (
				b > -1.45 ||
				(a > 3.04 && b > -6.16) ||
				Math.hypot(a + 3, b + 4) < 1.06 ||
				a < -4.31
			)
				return;
			if (a > 3.68) upper = false;
		} else {
			if (b > 0.0 && Math.abs(a) > 1.43) return;
			if (b > 0.0 && Math.hypot(a + 1.62, b - 5.65) < 0.59) return;
			if (
				(b > -0.34 && b < 0.36 && Math.abs(a) > 0.59) ||
				(b > -1.1 && b < 0 && Math.abs(a) > 0.59 && Math.abs(a) < 1.15)
			)
				return;
			if (Math.abs(b) < 0.32 && door < 0.84) return;
			if (furniture.some(([l, r, f, k]) => a > l && a < r && b > f && b < k))
				return;
			if (b < -1.81 && a > 3.02 && a < 3.67 && b > -6.16) return;
			if (a > 3.02 && b <= -6.16 && a <= 3.67) upper = true;
		}
		steps += Math.hypot(a - x, b - z);
		x = a;
		z = b;
	}
	// 金毛循小径迎接，转过身先穿门，沿地毯边缘停下。
	let lead = reduce ? 5.75 : 1.2;
	function pets(dt: number, pat: number) {
		if (z < 7.68) turn = true;
		const prev = lead;
		const goal = turn ? clamp(z - 2.51, -3.26, 5.1) : 5.75;
		const pos = dog.root.position;
		const side = (distance: number) =>
			-0.64 * smoothstep(distance, 1, 5) -
			1.61 * smoothstep(-distance, 1.13, 3.26);
		const direction = goal > lead ? 1 : -1;
		const tangent = Math.atan2(
			side(lead + direction * 0.06) - side(lead),
			direction * 0.06,
		);
		const angle = dog.root.rotation.y;
		const delta =
			T.MathUtils.euclideanModulo(tangent - angle + Math.PI, Math.PI * 2) -
			Math.PI;
		if (Math.abs(goal - lead) > 0.002) {
			dog.root.rotation.y += clamp(delta, -dt * 5, dt * 5);
			const speed = turn ? 3.56 : 2.14;
			if (Math.abs(delta) < 0.68)
				lead +=
					direction *
					Math.min(
						Math.abs(goal - lead),
						dt * speed * Math.min(1, 0.13 + Math.abs(goal - lead) * 1.8),
					);
		}
		const travel = Math.hypot(side(prev) - side(lead), prev - lead);
		pos.set(side(lead), lead > 0 ? 0.022 : 0.038, lead);
		// 抵达后先沿最短方向转身，再伏到地毯上，避免行走和休息争抢朝向。
		const arrived = goal === -3.26 && Math.abs(goal - lead) <= 0.002;
		const face =
			T.MathUtils.euclideanModulo(
				Math.PI * 0.167 - dog.root.rotation.y + Math.PI,
				2 * Math.PI,
			) - Math.PI;
		if (arrived) dog.root.rotation.y += clamp(face, -dt * 3, dt * 3);
		rest = damp(
			rest,
			arrived && Math.abs(face) < 0.16 && pat === 0 ? 1 : 0,
			5,
			dt,
		);
		const gaze = arrived
			? clamp(Math.atan2(x - pos.x, z - pos.z) - Math.PI * 0.167, -0.38, 0.38)
			: 0;
		dog.animate(reduce ? 0 : time, dt, travel, rest, gaze * rest, pat);

		const prevCat = catX;
		if (z < 0 || reduce)
			catX = Math.min(-2.72, catX + (reduce ? 2 : dt * 0.52));
		if (catX >= -2.72) catYaw = damp(catYaw, 0.55, 4, dt);
		cat.root.position.set(catX, 0.75, -4.56);
		cat.root.rotation.y = catYaw;
		cat.animate(
			reduce ? 0 : time,
			dt,
			catX - prevCat,
			0.7 * smoothstep(1.57 - catYaw, 0, 1) * (1 - pat),
			0.18,
			pat,
		);
	}
	function update(dt: number, pat: number, dim: boolean) {
		time += dt;
		const key = (s: string) => Number(keys.has(s));
		look(
			(key("ArrowRight") - key("ArrowLeft")) * dt * 1.83,
			(key("ArrowDown") - key("ArrowUp")) * dt * 1.23,
		);
		const forward = key("KeyW") - key("KeyS");
		const right = key("KeyD") - key("KeyA");
		const speed = (dt * 2.72) / Math.max(1, Math.hypot(forward, right));
		const before = steps;
		move(x + speed * (right * Math.cos(yaw) - forward * Math.sin(yaw)), z);
		move(x, z - speed * (forward * Math.cos(yaw) + right * Math.sin(yaw)));
		pets(dt, pat);
		door = damp(
			door,
			(Math.abs(z) < 2.24 && Math.abs(x) < 1.7) || (turn && Math.abs(lead) < 2)
				? 1
				: 0,
			6,
			dt,
		);
		house.doors[0].rotation.y = door * 1.59;
		house.doors[1].rotation.y = -door * 1.59;
		const altitude = upper
			? 3.7
			: x > 3.02
				? 3.7 * clamp((-z - 1.875) / 4, 0, 1)
				: 0;
		const zone = altitude > 3.52 ? 2 : z > 0.0 ? 0 : 1;
		house.noon.value = smoothstep(altitude, 0.32, 3.65);
		house.light.intensity = dim ? 0 : 7;
		cam.position.set(
			x,
			1.56 + altitude + (reduce ? 0 : Math.sin(steps * 5) * 0.019),
			z,
		);
		cam.rotation.set(pitch, yaw, 0, "YXZ");
		cam.updateMatrixWorld();
		house.sky.position.copy(cam.position);
		for (const { el, point, zone: area } of spots) {
			if (el.dataset.action === "cat") point.x = catX;
			if (el.dataset.action === "dog")
				point.copy(dog.root.position).y += 0.55 - rest * 0.19;
			const here = el.dataset.action === "dog" ? (lead > 0 ? 0 : 1) : area;
			const v = point.clone().project(cam);
			el.hidden =
				zone !== here ||
				Math.abs(v.z) > 1 ||
				Math.abs(v.x) > 0.97 ||
				Math.abs(v.y) > 0.95 ||
				(altitude > 0 && zone === 1);
			if (!el.hidden) {
				el.style.left = `${(v.x + 1) * 50}%`;
				el.style.top = `${(1 - v.y) * 50}%`;
			}
		}
		renderer.render(scene, cam);
		return { zone, moving: steps !== before };
	}
	function dispose() {
		const materials = new Set<T.Material>();
		const shapes = new Set<T.BufferGeometry>();
		scene.traverse((o) => {
			if (o instanceof T.InstancedMesh) o.dispose();
			if (o instanceof T.Mesh || o instanceof T.Sprite) {
				if (o instanceof T.Mesh) shapes.add(o.geometry);
				for (const m of Array.isArray(o.material) ? o.material : [o.material])
					materials.add(m);
			}
		});
		for (const m of materials) m.dispose();
		for (const g of shapes) g.dispose();
		house.surfaces.dispose();
		house.sun.shadow.dispose();
		house.haze.dispose();
		renderer.dispose();
	}
	return { update, keys, look, resize, dispose };
}
