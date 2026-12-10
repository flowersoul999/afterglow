/** 日常小剧场的演示时间，与站长实时状态无关。 */
export const DAY_STOPS = [
	{ progress: 0, minutes: 420, time: "07:00" },
	{ progress: 0.2, minutes: 495, time: "08:15" },
	{ progress: 0.4, minutes: 570, time: "09:30" },
	{ progress: 0.6, minutes: 1110, time: "18:30" },
	{ progress: 0.8, minutes: 1230, time: "20:30" },
] as const;

/** 设备本地时钟反推剧情；凌晨到起床前沿用睡眠画面。 */
export function getDayProgressAtMinutes(minutes: number): number {
	if (!Number.isFinite(minutes) || minutes < 420 || minutes >= 1380) return 1;
	for (let i = 0; i < DAY_STOPS.length; i++) {
		const start = DAY_STOPS[i].minutes;
		const end = DAY_STOPS[i + 1]?.minutes ?? 1380;
		if (minutes < end) return (i + (minutes - start) / (end - start)) / 5;
	}
	return 1;
}

export type DayEggKind = "wave" | "pets" | "notes" | "score" | "meteor";
export type DayInteraction = { kind: DayEggKind; phase: number };

export function getDayEggDuration(kind: DayEggKind): number {
	return kind === "score" ? 2600 : 1600;
}

export function getDayEggKind(
	action: string,
	petsVisible: boolean,
): DayEggKind {
	if (petsVisible) return "pets";
	if (action === "guitar") return "notes";
	if (action === "basketball") return "score";
	if (action === "cinema") return "meteor";
	return "wave";
}

export function canTriggerDayEgg(last: number, now: number): boolean {
	return now - last >= 1600;
}

export type DayActivity =
	| "work"
	| "cinema"
	| "basketball"
	| "guitar"
	| "supermarket"
	| "mall"
	| "restaurant";
/** 往返方式：骑车、散步或共享电单车。 */
export type DayTravel = "bike" | "walk" | "scooter";
/** 乘坐工具：地铁或公交。 */
export type DayRide = "subway" | "bus";
export type DayCommute = {
	out: DayTravel;
	outRide: DayRide;
	back: DayTravel;
	backRide: DayRide;
};
export type DaySchedule = {
	seed: number;
	palette: number;
	activities: [DayActivity, DayActivity, DayActivity];
	commute: DayCommute;
};

export function createDaySchedule(seed: number): DaySchedule {
	let state = seed >>> 0;
	const random = (): number => {
		state = (state + 0x6d2b79f5) | 0;
		let value = Math.imul(state ^ (state >>> 15), 1 | state);
		value ^= value + Math.imul(value ^ (value >>> 7), 61 | value);
		return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
	};
	const pool: DayActivity[] = [
		"cinema",
		"basketball",
		"guitar",
		"supermarket",
		"mall",
		"restaurant",
	];
	for (let i = pool.length - 1; i > 0; i--) {
		const j = Math.floor(random() * (i + 1));
		[pool[i], pool[j]] = [pool[j], pool[i]];
	}
	const workday = random() < 0.35;
	// 通勤方式每天重抽：出门段与回程段各自独立，乘坐工具也不绑定地铁。
	const travels: DayTravel[] = ["bike", "walk", "scooter"];
	const commute: DayCommute = {
		out: travels[Math.floor(random() * travels.length)],
		outRide: random() < 0.58 ? "subway" : "bus",
		back: travels[Math.floor(random() * travels.length)],
		backRide: random() < 0.58 ? "subway" : "bus",
	};
	return {
		seed: seed >>> 0,
		palette: Math.floor(random() * 3),
		activities: workday
			? ["work", pool[0], pool[1]]
			: [pool[0], pool[1], pool[2]],
		commute,
	};
}

export function getDayState(progress: number): {
	progress: number;
	scene: number;
	time: string;
} {
	const safe = Number.isFinite(progress)
		? Math.max(0, Math.min(1, progress))
		: 0;
	const position = safe * DAY_STOPS.length;
	const scene = Math.min(DAY_STOPS.length - 1, Math.floor(position));
	const start = DAY_STOPS[scene].minutes;
	const end = DAY_STOPS[scene + 1]?.minutes ?? 1380;
	const minutes = Math.round(start + (end - start) * (position - scene));
	const time = `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
	return { progress: safe, scene, time };
}

/** 场景更换后的淡入进度，允许打断后从当前画面重新衔接。 */
export function getSceneTransition(elapsed: number): number {
	const fraction = Number.isFinite(elapsed)
		? Math.max(0, Math.min(1, elapsed / 520))
		: 0;
	return 1 - (1 - fraction) ** 3;
}

const STORY_BEATS = [
	{
		at: 0,
		action: "wake",
		backdrop: "morning",
		pose: "wake",
		from: 56,
		to: 56,
		travel: 0,
	},
	{
		at: 0.04,
		action: "dress",
		backdrop: "morning",
		pose: "dress",
		from: 56,
		to: 128,
		travel: 0.3,
	},
	{
		at: 0.08,
		action: "breakfast",
		backdrop: "morning",
		pose: "eat",
		from: 128,
		to: 220,
		travel: 0.35,
	},
	{
		at: 0.13,
		action: "leave",
		backdrop: "morning",
		pose: "walk",
		from: 220,
		to: 350,
		travel: 1,
	},
	{
		at: 0.2,
		action: "cycle",
		backdrop: "street",
		pose: "cycle",
		from: 45,
		to: 235,
		travel: 1,
	},
	{
		at: 0.245,
		action: "station",
		backdrop: "station",
		pose: "walk",
		from: 60,
		to: 170,
		travel: 1,
	},
	{
		at: 0.28,
		action: "train",
		backdrop: "train",
		pose: "ride",
		from: 135,
		to: 170,
		travel: 1,
	},
	{
		at: 0.36,
		action: "arrive",
		backdrop: "office",
		pose: "walk",
		from: 60,
		to: 165,
		travel: 1,
	},
	{
		at: 0.4,
		action: "work",
		backdrop: "office",
		pose: "work",
		from: 165,
		to: 165,
		travel: 0,
	},
	{
		at: 0.54,
		action: "coffee",
		backdrop: "office",
		pose: "coffee",
		from: 165,
		to: 245,
		travel: 0.4,
	},
	{
		at: 0.575,
		action: "pack",
		backdrop: "office",
		pose: "pack",
		from: 245,
		to: 330,
		travel: 0.5,
	},
	{
		at: 0.6,
		action: "trainHome",
		backdrop: "trainDusk",
		pose: "ride",
		from: 145,
		to: 185,
		travel: 1,
	},
	{
		at: 0.69,
		action: "walkHome",
		backdrop: "stationDusk",
		pose: "walk",
		from: 60,
		to: 170,
		travel: 1,
	},
	{
		at: 0.735,
		action: "cycleHome",
		backdrop: "streetDusk",
		pose: "cycle",
		from: 45,
		to: 235,
		travel: 1,
	},
	{
		at: 0.8,
		action: "unlock",
		backdrop: "home",
		pose: "unlock",
		from: 48,
		to: 85,
		travel: 0.4,
	},
	{
		at: 0.835,
		action: "pet",
		backdrop: "home",
		pose: "pet",
		from: 85,
		to: 145,
		travel: 0.35,
	},
	{
		at: 0.88,
		action: "dinner",
		backdrop: "home",
		pose: "eat",
		from: 145,
		to: 220,
		travel: 0.35,
	},
	{
		at: 0.935,
		action: "relax",
		backdrop: "home",
		pose: "relax",
		from: 220,
		to: 295,
		travel: 0.4,
	},
	{
		at: 0.98,
		action: "sleep",
		backdrop: "home",
		pose: "sleep",
		from: 295,
		to: 365,
		travel: 0.35,
	},
] as const;

const TRAVEL_POSE: Record<DayTravel, string> = {
	bike: "cycle",
	walk: "walk",
	scooter: "scooter",
};
const TRAVEL_OUT: Record<DayTravel, string> = {
	bike: "cycle",
	walk: "walkOut",
	scooter: "scooter",
};
const TRAVEL_BACK: Record<DayTravel, string> = {
	bike: "cycleHome",
	walk: "walkBack",
	scooter: "scooterHome",
};

/** 通勤段按当天抽到的出行方式改写动作与背景，其余剧情保持固定节拍。 */
function applyCommute(
	action: string,
	backdrop: string,
	pose: string,
	commute: DayCommute,
): { action: string; backdrop: string; pose: string } {
	if (action === "cycle")
		return {
			action: TRAVEL_OUT[commute.out],
			backdrop,
			pose: TRAVEL_POSE[commute.out],
		};
	if (action === "cycleHome")
		return {
			action: TRAVEL_BACK[commute.back],
			backdrop,
			pose: TRAVEL_POSE[commute.back],
		};
	if (action === "station")
		return commute.outRide === "bus"
			? { action: "busStop", backdrop: "busStop", pose }
			: { action, backdrop, pose };
	if (action === "train")
		return commute.outRide === "bus"
			? { action: "bus", backdrop: "bus", pose: "ride" }
			: { action, backdrop, pose };
	if (action === "trainHome")
		return commute.backRide === "bus"
			? { action: "busHome", backdrop: "busDusk", pose: "ride" }
			: { action, backdrop, pose };
	if (action === "walkHome")
		return commute.backRide === "bus"
			? { action: "busStopHome", backdrop: "busStopDusk", pose }
			: { action, backdrop, pose };
	return { action, backdrop, pose };
}

export function getDayStory(
	progress: number,
	schedule?: DaySchedule,
): {
	action: string;
	actorX: number;
	worldX: number;
	cameraX: number;
	phase: number;
	pose: string;
	backdrop: string;
	palette: number;
} {
	const safe = getDayState(progress).progress;
	// 三项日常压缩在 0.36–0.60，之后再走下班通勤，晚间车程与站台才有机会出场。
	if (schedule && safe >= 0.36 && safe < 0.6) {
		const slot = safe < 0.44 ? 0 : safe < 0.52 ? 1 : 2;
		const start = [0.36, 0.44, 0.52][slot];
		const end = [0.44, 0.52, 0.6][slot];
		const local = (safe - start) / (end - start);
		const travel = Math.min(1, local / 0.22);
		const phase = Math.max(0, (local - 0.22) / 0.78);
		const action = schedule.activities[slot];
		const places: Record<DayActivity, { backdrop: string; pose: string }> = {
			work: { backdrop: "office", pose: "work" },
			cinema: { backdrop: "cinema", pose: "movie" },
			basketball: { backdrop: "court", pose: "ball" },
			guitar: { backdrop: "musicPark", pose: "guitar" },
			supermarket: { backdrop: "supermarket", pose: "shop" },
			mall: { backdrop: "mall", pose: "shop" },
			restaurant: { backdrop: "restaurant", pose: "eat" },
		};
		const worldX =
			65 +
			100 * (travel * travel * (3 - 2 * travel)) +
			(places[action].pose === "shop" ? phase * 45 : 0);
		const actorX = 0.13 + 0.74 * safe;
		return {
			action,
			backdrop: places[action].backdrop,
			pose: local < 0.22 ? "walk" : places[action].pose,
			worldX,
			actorX,
			cameraX: worldX - actorX * 360,
			phase,
			palette: schedule.palette,
		};
	}
	let index = 0;
	while (index + 1 < STORY_BEATS.length && safe >= STORY_BEATS[index + 1].at)
		index++;
	const beat = STORY_BEATS[index];
	const local = Math.max(
		0,
		Math.min(
			1,
			(safe - beat.at) / ((STORY_BEATS[index + 1]?.at ?? 1) - beat.at),
		),
	);
	const travel = Math.min(1, local / (beat.travel || 1));
	const worldX =
		beat.from + (beat.to - beat.from) * (travel * travel * (3 - 2 * travel));
	const travelling = beat.travel > 0 && beat.travel < 1 && local < beat.travel;
	const actorX = 0.13 + 0.74 * safe;
	const resolved = schedule
		? applyCommute(
				beat.action,
				beat.backdrop,
				travelling ? "walk" : beat.pose,
				schedule.commute,
			)
		: {
				action: beat.action,
				backdrop: beat.backdrop,
				pose: travelling ? "walk" : beat.pose,
			};
	return {
		action: resolved.action,
		backdrop: resolved.backdrop,
		actorX,
		worldX,
		cameraX: worldX - actorX * 360,
		pose: resolved.pose,
		phase:
			beat.travel > 0 && beat.travel < 1
				? Math.max(0, (local - beat.travel) / (1 - beat.travel))
				: local,
		palette: schedule?.palette ?? 0,
	};
}

export function dampDayValue(
	current: number,
	target: number,
	elapsed: number,
	response = 140,
): number {
	if (!Number.isFinite(elapsed) || elapsed <= 0) return current;
	const duration = Number.isFinite(response) && response > 0 ? response : 140;
	return current + (target - current) * (1 - Math.exp(-elapsed / duration));
}

export function getDayPets(
	progress: number,
	schedule?: DaySchedule,
): {
	visible: boolean;
	mood: string;
	catX: number;
	dogX: number;
	affection: number;
	opacity: number;
} {
	const safe = getDayState(progress).progress;
	const story = getDayStory(safe, schedule);
	const clamp = (value: number): number => Math.max(0, Math.min(1, value));
	const smooth = (value: number): number => {
		const t = clamp(value);
		return t * t * (3 - 2 * t);
	};
	if (story.backdrop === "morning") {
		const follow = smooth((safe - 0.035) / 0.05);
		return {
			visible: true,
			mood: story.action === "wake" ? "rest" : "follow",
			affection: 0,
			catX: 82 + (Math.min(310, story.worldX - 22) - 82) * follow,
			dogX: 98 + (Math.min(285, story.worldX - 45) - 98) * follow,
			opacity: 1 - smooth((safe - 0.192) / 0.008),
		};
	}
	if (story.backdrop !== "home")
		return {
			visible: false,
			mood: "rest",
			catX: 0,
			dogX: 0,
			affection: 0,
			opacity: 0,
		};
	const base = {
		visible: true,
		opacity: smooth((safe - 0.8) / 0.012),
		affection: 0,
	};
	if (story.action === "unlock")
		return {
			...base,
			mood: "greet",
			catX: 126 + (story.worldX + 18 - 126) * story.phase,
			dogX: 154 + (story.worldX + 42 - 154) * story.phase,
		};
	if (story.action === "pet")
		return {
			...base,
			mood: "cuddle",
			catX: story.worldX + 8,
			dogX: story.worldX + 37,
			affection: story.pose === "pet" ? smooth(story.phase * 2) : 0,
		};
	if (story.action === "sleep")
		return { ...base, mood: "sleep", catX: 336, dogX: 322 };
	if (story.action === "relax")
		return { ...base, mood: "rest", catX: 270, dogX: 254 };
	return {
		...base,
		mood: "follow",
		catX: story.worldX - 23,
		dogX: story.worldX - 48,
	};
}
