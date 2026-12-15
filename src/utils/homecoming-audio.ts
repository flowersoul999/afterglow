// 声音只在访客主动开启后合成，无网络请求。
export function homeAudio() {
	const audio = new AudioContext();
	const master = audio.createGain();
	master.gain.value = 0.23;
	master.connect(audio.destination);
	const noise = audio.createBuffer(1, audio.sampleRate * 3, audio.sampleRate);
	const samples = noise.getChannelData(0);
	for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
	const source = audio.createBufferSource();
	source.buffer = noise;
	source.loop = true;
	const filter = audio.createBiquadFilter();
	filter.type = "lowpass";
	filter.frequency.value = 760;
	const wind = audio.createGain();
	wind.gain.value = 0.18;
	source.connect(filter).connect(wind).connect(master);
	source.start();
	function note(
		start: number,
		from: number,
		to: number,
		duration: number,
		volume: number,
		kind: OscillatorType,
	) {
		const osc = audio.createOscillator();
		const gain = audio.createGain();
		osc.type = kind;
		osc.frequency.setValueAtTime(from, start);
		osc.frequency.exponentialRampToValueAtTime(to, start + duration);
		gain.gain.setValueAtTime(0.001, start);
		gain.gain.exponentialRampToValueAtTime(volume, start + 0.03);
		gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
		osc.connect(gain).connect(master);
		osc.start(start);
		osc.stop(start + duration);
	}
	function bark() {
		for (const offset of [0, 0.34]) {
			const t = audio.currentTime + offset;
			for (const h of [1, 2, 3])
				note(t, 335 * h, 104 * h, 0.24, 0.38 / h, "triangle");
		}
	}
	let foot = 0;
	return {
		bark,
		update(p: number, walk: number) {
			const t = audio.currentTime;
			const inside = p > 1.6 && p < 5.2;
			filter.frequency.setTargetAtTime(inside ? 480 : 1300, t, 0.25);
			wind.gain.setTargetAtTime(
				(inside ? 0.13 : 0.26) + Math.sin(t * 1.5) * 0.045,
				t,
				0.25,
			);
			if (walk > 0.2 && t > foot) {
				note(t, 116, 48, 0.16, 0.22, "sine");
				foot = t + 0.32;
			}
		},
		mute(off: boolean) {
			master.gain.setTargetAtTime(off ? 0 : 0.23, audio.currentTime, 0.12);
		},
		stop() {
			void audio.close();
		},
	};
}
