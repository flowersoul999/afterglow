/**
 * 移动端首页头像的「上班状态」。
 *
 * 海湾与菜单都在 6 点和 18 点切换昼夜。状态胶囊独立跟随
 * `homeConfig.workHours`，可选的上下班头像也跟随这组时段。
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
		root.dataset.sky = hour >= 6 && hour < 18 ? "day" : "night";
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
