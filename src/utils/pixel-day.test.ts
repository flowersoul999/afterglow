import assert from "node:assert/strict";
import test from "node:test";
import * as day from "./pixel-day.ts";
import {
	createDaySchedule,
	dampDayValue,
	getDayPets,
	getDayState,
	getDayStory,
	getSceneTransition,
} from "./pixel-day.ts";
import { solveDayLimb } from "./pixel-day-motion.ts";

test("五个停靠点对应正确场景和演示时间", () => {
	assert.deepEqual(
		[0, 0.2, 0.4, 0.6, 0.8].map((p) => getDayState(p)),
		[
			{ progress: 0, scene: 0, time: "07:00" },
			{ progress: 0.2, scene: 1, time: "08:15" },
			{ progress: 0.4, scene: 2, time: "09:30" },
			{ progress: 0.6, scene: 3, time: "18:30" },
			{ progress: 0.8, scene: 4, time: "20:30" },
		],
	);
});

test("关节长度守恒，手部目标不可达时收回到手臂能碰到的位置", () => {
	for (const target of [
		{ x: 40, y: -50 },
		{ x: 6, y: -29 },
		{ x: 12, y: -17 },
		{ x: -15, y: -8 },
	]) {
		const origin = { x: 7, y: -29 };
		const result = solveDayLimb(origin, target, 10.5, 10.5, -1);
		assert.ok(
			Math.hypot(result.end.x - origin.x, result.end.y - origin.y) <= 21,
		);
		assert.ok(
			Math.abs(
				Math.hypot(result.joint.x - origin.x, result.joint.y - origin.y) - 10.5,
			) < 1e-8,
		);
		assert.ok(
			Math.abs(
				Math.hypot(
					result.end.x - result.joint.x,
					result.end.y - result.joint.y,
				) - 10.5,
			) < 1e-8,
		);
	}
});

test("随机日程由种子固定，三项活动不重复，能覆盖工作与六类生活场景", () => {
	assert.deepEqual(createDaySchedule(42), createDaySchedule(42));
	const seen = new Set<string>();
	const signatures = new Set<string>();
	for (let seed = 0; seed < 100; seed++) {
		const schedule = createDaySchedule(seed);
		assert.equal(new Set(schedule.activities).size, 3);
		schedule.activities.forEach((activity) => {
			seen.add(activity);
		});
		signatures.add(schedule.activities.join(","));
	}
	assert.ok(signatures.size > 20);
	for (const name of [
		"work",
		"cinema",
		"basketball",
		"guitar",
		"supermarket",
		"mall",
		"restaurant",
	])
		assert.ok(seen.has(name));
});

test("拖动过程中日程不会重新随机，前后回看保留同一个活动", () => {
	const schedule = createDaySchedule(63);
	for (const [index, p] of [0.4, 0.48, 0.56].entries()) {
		const first = getDayStory(p, schedule);
		assert.equal(first.action, schedule.activities[index]);
		getDayStory(0.99, schedule);
		assert.deepEqual(getDayStory(p, schedule), first);
	}
	assert.equal(getDayPets(0.87, schedule).mood, "cuddle");
});

test("每天的通勤在骑车、步行、电单车与地铁、公交之间重抽，同种子稳定", () => {
	assert.deepEqual(createDaySchedule(7).commute, createDaySchedule(7).commute);
	const seen = new Set<string>();
	for (let seed = 0; seed < 160; seed++) {
		const { commute } = createDaySchedule(seed);
		seen.add(
			[commute.out, commute.outRide, commute.back, commute.backRide].join("|"),
		);
	}
	assert.ok(seen.size > 12);
	for (const mode of ["bike", "walk", "scooter"]) {
		assert.ok(
			[...seen].some((key) => key.startsWith(`${mode}|`)),
			`${mode} 应该会出现`,
		);
	}
	for (const ride of ["subway", "bus"]) {
		assert.ok([...seen].some((key) => key.includes(`|${ride}|`)));
	}
});

test("公交日走站台、车厢与黄昏车厢，下车后换成电单车回家", () => {
	const schedule = {
		seed: 9,
		palette: 1,
		activities: ["work", "cinema", "mall"] as ["work", "cinema", "mall"],
		commute: {
			out: "walk",
			outRide: "bus",
			back: "scooter",
			backRide: "bus",
		} as const,
	};
	assert.deepEqual(
		[0.215, 0.255, 0.31, 0.64, 0.72, 0.76].map(
			(p) => getDayStory(p, schedule).action,
		),
		["walkOut", "busStop", "bus", "busHome", "busStopHome", "scooterHome"],
	);
	assert.equal(getDayStory(0.215, schedule).pose, "walk");
	assert.equal(getDayStory(0.255, schedule).backdrop, "busStop");
	assert.equal(getDayStory(0.31, schedule).backdrop, "bus");
	assert.equal(getDayStory(0.31, schedule).pose, "ride");
	assert.equal(getDayStory(0.64, schedule).backdrop, "busDusk");
	assert.equal(getDayStory(0.72, schedule).backdrop, "busStopDusk");
	assert.equal(getDayStory(0.76, schedule).backdrop, "streetDusk");
	assert.equal(getDayStory(0.76, schedule).pose, "scooter");
});

test("地铁日照旧进站上车，骑车日仍然是骑车去车站", () => {
	const schedule = {
		seed: 3,
		palette: 0,
		activities: ["cinema", "guitar", "restaurant"] as [
			"cinema",
			"guitar",
			"restaurant",
		],
		commute: {
			out: "bike",
			outRide: "subway",
			back: "walk",
			backRide: "subway",
		} as const,
	};
	assert.deepEqual(
		[0.215, 0.255, 0.31, 0.64, 0.72, 0.76].map(
			(p) => getDayStory(p, schedule).action,
		),
		["cycle", "station", "train", "trainHome", "walkHome", "walkBack"],
	);
	assert.equal(getDayStory(0.215, schedule).backdrop, "street");
	assert.equal(getDayStory(0.255, schedule).backdrop, "station");
	assert.equal(getDayStory(0.31, schedule).backdrop, "train");
	assert.equal(getDayStory(0.64, schedule).backdrop, "trainDusk");
	assert.equal(getDayStory(0.76, schedule).pose, "walk");
});

test("柔化动作保留中间状态，不越过目标，分帧结果一致", () => {
	const middle = dampDayValue(0, 1, 32);
	assert.ok(middle > 0 && middle < 1);
	assert.ok(
		Math.abs(dampDayValue(dampDayValue(0, 1, 16), 1, 16) - middle) < 1e-9,
	);
	assert.equal(dampDayValue(3, 8, -10), 3);
	assert.equal(dampDayValue(3, 8, Number.NaN), 3);
	assert.ok(dampDayValue(1, 0, 100) >= 0);
});

test("布偶和金毛在家陪伴、跟随与迎接，通勤时留在家里", () => {
	assert.equal(getDayPets(0.02).visible, true);
	assert.equal(getDayPets(0.115).mood, "follow");
	assert.equal(getDayPets(0.32).visible, false);
	assert.equal(getDayPets(0.82).mood, "greet");
	assert.equal(getDayPets(0.87).mood, "cuddle");
	assert.ok(getDayPets(0.87).affection > 0);
	assert.equal(getDayPets(0.995).mood, "sleep");
	assert.notEqual(getDayPets(0.87).catX, getDayPets(0.87).dogX);
});

test("拖动依次驱动起床、穿衣、早餐、出门、骑车和地铁等日常行动", () => {
	assert.deepEqual(
		[
			0, 0.06, 0.11, 0.17, 0.215, 0.255, 0.31, 0.38, 0.46, 0.56, 0.59, 0.64,
			0.72, 0.76, 0.82, 0.85, 0.91, 0.96, 0.995,
		].map((p) => getDayStory(p).action),
		[
			"wake",
			"dress",
			"breakfast",
			"leave",
			"cycle",
			"station",
			"train",
			"arrive",
			"work",
			"coffee",
			"pack",
			"trainHome",
			"walkHome",
			"cycleHome",
			"unlock",
			"pet",
			"dinner",
			"relax",
			"sleep",
		],
	);
});

test("人物始终跟随镜头，前后拖动以位置还原同一剧情状态", () => {
	for (const p of [0, 0.03, 0.1, 0.24, 0.5, 0.87, 1]) {
		assert.ok(Math.abs(getDayStory(p).actorX - (0.13 + 0.74 * p)) < 1e-9);
		const first = getDayStory(p);
		getDayStory(1);
		assert.deepEqual(getDayStory(p), first);
	}
	assert.equal(getDayStory(-1).action, "wake");
	assert.equal(getDayStory(2).action, "sleep");
});

test("时间在停靠点间插值，非法位置安全回退或截断", () => {
	assert.equal(getDayState(0.5).time, "14:00");
	assert.equal(getDayState(0.5).scene, 2);
	assert.equal(getDayState(-1).time, "07:00");
	assert.equal(getDayState(2).time, "23:00");
	assert.equal(getDayState(Number.NaN).progress, 0);
});

test("归家占据完整一段，接近终点不会丢失", () => {
	assert.equal(getDayState(0.85).scene, 4);
	assert.equal(getDayState(0.999).scene, 4);
	assert.equal(getDayState(1).scene, 4);
});

test("场景转场有连续中间帧，并在 520 毫秒内收束", () => {
	assert.equal(getSceneTransition(0), 0);
	assert.ok(getSceneTransition(130) > 0);
	assert.ok(getSceneTransition(130) < getSceneTransition(260));
	assert.ok(getSceneTransition(260) < 1);
	assert.equal(getSceneTransition(520), 1);
	assert.equal(getSceneTransition(1000), 1);
	assert.equal(getSceneTransition(-1), 0);
	assert.equal(getSceneTransition(Number.NaN), 0);
});

test("本地时钟反推时间轴，夜间睡眠，白天可精确还原每一分钟", () => {
	assert.equal(typeof day.getDayProgressAtMinutes, "function");
	for (const [minute, expected] of [
		[0, 1],
		[419, 1],
		[420, 0],
		[495, 0.2],
		[570, 0.4],
		[1110, 0.6],
		[1230, 0.8],
		[1380, 1],
		[1439, 1],
	])
		assert.ok(Math.abs(day.getDayProgressAtMinutes(minute) - expected) < 1e-8);
	for (let minute = 420; minute <= 1380; minute++) {
		const p = day.getDayProgressAtMinutes(minute);
		const text = day.getDayState(p).time;
		assert.equal(
			text,
			String(Math.floor(minute / 60)).padStart(2, "0") +
				":" +
				String(minute % 60).padStart(2, "0"),
		);
	}
	assert.equal(day.getDayProgressAtMinutes(Number.NaN), 1);
});
test("彩蛋按场景选择，冷却防止连续点击堆叠", () => {
	assert.equal(typeof day.getDayEggKind, "function");
	assert.equal(day.getDayEggKind("guitar", false), "notes");
	assert.equal(day.getDayEggKind("basketball", false), "score");
	assert.equal(day.getDayEggKind("cinema", false), "meteor");
	assert.equal(day.getDayEggKind("sleep", true), "pets");
	assert.equal(day.getDayEggKind("work", false), "wave");
	assert.equal(day.canTriggerDayEgg(1000, 1500), false);
	assert.equal(day.canTriggerDayEgg(1000, 2700), true);
});

test("投篮彩蛋为出手、入网和彩纸留出完整时间", () => {
	assert.equal(typeof day.getDayEggDuration, "function");
	assert.equal(day.getDayEggDuration("score"), 2600);
	assert.equal(day.getDayEggDuration("pets"), 1600);
});
