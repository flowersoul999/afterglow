import { unlockDiary } from "./index.js";

// 独立入口仅处理日记，站长身份由原登录服务确认。
export default {
	async fetch(request, env) {
		const url = new URL(request.url);
		if (url.origin !== "https://jojocode.cn" || url.pathname !== "/api/private/diary")
			return new Response(null, {status: 404});
		if (request.method !== "POST") return new Response(null, {status: 405});
		if (!env.DIARY_AUTH || !env.DIARY_VERIFIER || !env.DIARY_TOTAL)
			return new Response(null, {status: 503});
		return unlockDiary(request, env);
	},
};
