export const PAGE_SIZE = 8;

export const LIGHT_MODE = "light",
	DARK_MODE = "dark",
	SYSTEM_MODE = "system";
export const DEFAULT_THEME = LIGHT_MODE; // 仅作为向后兼容的默认值，实际使用 siteConfig.themeColor.defaultMode

/**
 * 页面背景风格（2026-11-24）
 * - `classic`：本站沿用了很久的黑白极简 —— 亮色纯白、暗色纯黑，灰阶全部零色度
 * - `warm`：暖纸 —— 亮色奶油米白 + 三团淡柔光，暗色仍是纯黑（站长要求暗色不动）
 * - `glass`：毛玻璃（2026-11-25 从旧博客 old-Jojo-blog 移植）——
 *   亮色淡雅底 + 底部彩色泡泡模糊 canvas（simplex 流场驱动）+
 *   全站卡片换白色半透明 + backdrop-blur，暗色仍是纯黑
 *
 * - `neutral`：素白，中性灰白实色表面；暗色采用近黑底和深灰表面。
 * 四种风格通过 `<html data-backdrop="...">` 切换，旧三种风格仍共用纯黑暗色。
 */
export const BACKDROP_CLASSIC = "classic",
	BACKDROP_WARM = "warm",
	BACKDROP_GLASS = "glass",
	BACKDROP_NEUTRAL = "neutral";
export type BackdropStyle =
	| typeof BACKDROP_CLASSIC
	| typeof BACKDROP_WARM
	| typeof BACKDROP_GLASS
	| typeof BACKDROP_NEUTRAL;
export const DEFAULT_BACKDROP_STYLE: BackdropStyle = BACKDROP_NEUTRAL;

/** 移动端「背景」按钮轮换顺序：素白 → 暖纸 → 毛玻璃 → 黑白 */
export const BACKDROP_CYCLE: BackdropStyle[] = [
	BACKDROP_NEUTRAL,
	BACKDROP_WARM,
	BACKDROP_GLASS,
	BACKDROP_CLASSIC,
];

// Banner height unit: vh
export const BANNER_HEIGHT = 35;
export const BANNER_HEIGHT_EXTEND = 30;
export const BANNER_HEIGHT_HOME = BANNER_HEIGHT + BANNER_HEIGHT_EXTEND;

// The height the main panel overlaps the banner, unit: rem
export const MAIN_PANEL_OVERLAPS_BANNER_HEIGHT = 3.5;

// Page width: rem
export const PAGE_WIDTH = 100;

// Category constants
export const UNCATEGORIZED = "uncategorized";
