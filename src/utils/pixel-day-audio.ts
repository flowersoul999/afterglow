import type { DayEggKind } from "@/utils/pixel-day";

type Theme = { notes: number[]; step: number; tone: OscillatorType };
const themes: Record<string, Theme> = {
	guitar: {
		notes: [196, 246.94, 293.66, 392, 329.63, 293.66, 246.94, 293.66],
		step: 0.32,
		tone: "triangle",
	},
	cinema: {
		notes: [164.81, 0, 246.94, 293.66, 0, 220, 196, 0],
		step: 0.65,
		tone: "sine",
	},
	basketball: {
		notes: [98, 0, 146.83, 0, 98, 110, 0, 146.83],
		step: 0.42,
		tone: "sine",
	},
	supermarket: {
		notes: [329.63, 392, 0, 440, 392, 0, 293.66, 0],
		step: 0.45,
		tone: "triangle",
	},
	mall: {
		notes: [261.63, 329.63, 392, 0, 440, 392, 329.63, 0],
		step: 0.48,
		tone: "sine",
	},
	restaurant: {
		notes: [174.61, 220, 261.63, 329.63, 293.66, 261.63, 220, 0],
		step: 0.58,
		tone: "sine",
	},
	work: {
		notes: [130.81, 0, 196, 261.63, 0, 164.81, 196, 0],
		step: 0.56,
		tone: "sine",
	},
	sleep: {
		notes: [130.81, 0, 164.81, 0, 196, 0, 164.81, 0],
		step: 0.95,
		tone: "sine",
	},
};
const morning: Theme = {
	notes: [261.63, 329.63, 392, 0, 329.63, 293.66, 261.63, 0],
	step: 0.6,
	tone: "triangle",
};
const home: Theme = {
	notes: [174.61, 261.63, 329.63, 0, 293.66, 220, 261.63, 0],
	step: 0.72,
	tone: "sine",
};
interface DayAudio {
	enable(value: boolean): Promise<boolean>;
	setActive(value: boolean): void;
	setScene(value: string): void;
	effect(kind: DayEggKind): void;
	dispose(): void;
}

/** 按手势创建音频上下文；页面外、后台和站点音乐播放时静音休眠。 */
export function createDayAudio(): DayAudio {
	let context: AudioContext | undefined;
	let master: GainNode | undefined;
	let enabled = false;
	let active = false;
	let disposed = false;
	let scene = "wake";
	let beat = 0;
	let next = 0;
	let loop = 0;
	let suspendTimer = 0;
	const buses = new Map<string, GainNode>();
	const voices = new Set<OscillatorNode>();
	const theme = (): Theme =>
		themes[scene] ??
		(["unlock", "pet", "dinner", "relax"].includes(scene) ? home : morning);
	const bus = (key: string): GainNode | undefined => {
		if (!context || !master) return;
		let node = buses.get(key);
		if (!node) {
			node = context.createGain();
			node.gain.value = key === scene || key === "effect" ? 1 : 0;
			node.connect(master);
			buses.set(key, node);
		}
		return node;
	};
	const note = (
		frequency: number,
		at: number,
		length: number,
		tone: OscillatorType,
		key: string,
		volume = 0.13,
		endFrequency = frequency,
	): void => {
		const target = bus(key);
		if (!context || !target || !frequency || voices.size >= 18) return;
		const oscillator = context.createOscillator();
		const gain = context.createGain();
		oscillator.type = tone;
		oscillator.frequency.setValueAtTime(frequency, at);
		oscillator.frequency.exponentialRampToValueAtTime(
			Math.max(20, endFrequency),
			at + length,
		);
		gain.gain.setValueAtTime(0.0001, at);
		gain.gain.exponentialRampToValueAtTime(volume, at + 0.012);
		gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
		oscillator.connect(gain);
		gain.connect(target);
		voices.add(oscillator);
		oscillator.onended = () => {
			voices.delete(oscillator);
			oscillator.disconnect();
			gain.disconnect();
		};
		oscillator.start(at);
		oscillator.stop(at + length + 0.02);
	};
	const stopVoices = (): void => {
		for (const voice of voices) {
			try {
				voice.stop();
			} catch {
				/* 已结束的音符无需重复停止。 */
			}
		}
	};
	const pulse = (): void => {
		if (!context || !enabled || !active || disposed) return;
		const pattern = theme();
		next = Math.max(next, context.currentTime + 0.02);
		while (next < context.currentTime + 0.25) {
			const frequency = pattern.notes[beat % pattern.notes.length];
			note(
				frequency,
				next,
				scene === "basketball" ? 0.14 : 0.72,
				pattern.tone,
				scene,
				scene === "sleep" ? 0.07 : 0.13,
				scene === "basketball" && frequency ? frequency / 2 : frequency,
			);
			beat++;
			next += pattern.step;
		}
	};
	const sync = (): void => {
		clearTimeout(suspendTimer);
		if (!context || !master) return;
		if (!enabled || !active || disposed) {
			clearInterval(loop);
			loop = 0;
			master.gain.cancelScheduledValues(context.currentTime);
			master.gain.setTargetAtTime(0, context.currentTime, 0.025);
			suspendTimer = window.setTimeout(() => {
				stopVoices();
				void context?.suspend().catch(() => {});
			}, 100);
			return;
		}
		master.gain.cancelScheduledValues(context.currentTime);
		master.gain.setTargetAtTime(0.32, context.currentTime, 0.06);
		void context
			.resume()
			.then(() => {
				if (!enabled || !active || disposed || loop) return;
				next = context?.currentTime ?? 0;
				pulse();
				loop = window.setInterval(pulse, 120);
			})
			.catch(() => {});
	};
	return {
		async enable(value: boolean): Promise<boolean> {
			if (disposed) return false;
			enabled = value;
			if (enabled && !context) {
				try {
					context = new AudioContext();
					master = context.createGain();
					master.gain.value = 0;
					const filter = context.createBiquadFilter();
					filter.type = "lowpass";
					filter.frequency.value = 2200;
					master.connect(filter);
					filter.connect(context.destination);
					await context.resume();
				} catch {
					enabled = false;
					void context?.close().catch(() => {});
					context = undefined;
					master = undefined;
				}
			}
			sync();
			return enabled;
		},
		setActive(value: boolean): void {
			if (value === active) return;
			active = value;
			sync();
		},
		setScene(value: string): void {
			if (scene === value) return;
			const old = bus(scene);
			scene = value;
			beat = 0;
			if (context) {
				next = context.currentTime + 0.04;
				old?.gain.setTargetAtTime(0, context.currentTime, 0.12);
				bus(scene)?.gain.setTargetAtTime(1, context.currentTime, 0.12);
			}
		},
		effect(kind: DayEggKind): void {
			if (!enabled || !active || !context) return;
			const at = context.currentTime + 0.02;
			if (kind === "pets") {
				note(620, at, 0.23, "sine", "effect", 0.13, 910);
				note(180, at + 0.27, 0.12, "triangle", "effect", 0.1, 110);
			} else {
				const frequencies =
					kind === "notes"
						? [196, 246.94, 293.66, 392]
						: kind === "score"
							? [523.25, 659.25, 783.99]
							: kind === "meteor"
								? [880, 659.25, 440]
								: [523.25, 659.25];
				frequencies.forEach((frequency, index) => {
					note(frequency, at + index * 0.09, 0.28, "triangle", "effect", 0.1);
				});
			}
		},
		dispose(): void {
			disposed = true;
			enabled = false;
			clearInterval(loop);
			clearTimeout(suspendTimer);
			stopVoices();
			void context?.close().catch(() => {});
			buses.clear();
		},
	};
}
