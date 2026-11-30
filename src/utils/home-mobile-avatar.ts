/**
 * 移动端首页头像的「上班状态」。
 *
 * 参考站的头像挂了一枚「上班中」小胶囊，会随时间变化。这里沿用同一套语义：
 * 落在 `homeConfig.workHours` 区间内显示上班态（粉色描边环 + 呼吸圆点），
 * 之外显示休息态（环与字都降饱和）—— 落在不同状态时还能顺带换头像，
 * 只要 `avatarOnWork` / `avatarOffWork` 指向两张不同的图（相同时只渲染一张）。
 *
 * 状态只依赖本机时间，不请求任何接口：每分钟对一次，切回前台时补一次，
 * 跨过上下班边界不用刷新页面。
 */

const SYNC_INTERVAL_MS = 60_000;
const DEFAULT_WORK_START = 9;
const DEFAULT_WORK_END = 18;

export function initHomeMobileAvatarStatus(root: HTMLElement): () => void {
	const wrap = root.querySelector<HTMLElement>("[data-mobile-avatar]");
	if (!wrap) return () => undefined;

	const label = wrap.querySelector<HTMLElement>("[data-avatar-status-text]");
	const start = Number(wrap.dataset.workStart) || DEFAULT_WORK_START;
	const end = Number(wrap.dataset.workEnd) || DEFAULT_WORK_END;

	const sync = () => {
		const hour = new Date().getHours();
		const isOnWork =
			start <= end ? hour >= start && hour < end : hour >= start || hour < end;
		const status = isOnWork ? "on" : "off";
		if (wrap.dataset.workStatus !== status) wrap.dataset.workStatus = status;
		if (!label) return;
		const text = isOnWork ? wrap.dataset.labelOn : wrap.dataset.labelOff;
		if (text && label.textContent !== text) label.textContent = text;
	};

	sync();
	const timer = window.setInterval(sync, SYNC_INTERVAL_MS);
	// 手机锁屏 / 切后台时定时器会被节流，回到前台立刻补一次
	const onVisibilityChange = () => {
		if (document.visibilityState === "visible") sync();
	};
	document.addEventListener("visibilitychange", onVisibilityChange);

	return () => {
		window.clearInterval(timer);
		document.removeEventListener("visibilitychange", onVisibilityChange);
	};
}
