import { readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const root = "dist/_astro";
const assets = readdirSync(root, { recursive: true }).filter((name) =>
	/\.(?:m?js|css)$/.test(name),
);
const empty = assets.filter((name) => statSync(join(root, name)).size === 0);
if (!assets.length || empty.length) {
	throw new Error("缺少构建资源或存在空文件：" + empty.join(", "));
}
console.log("已检查脚本和样式文件数量", assets.length);
