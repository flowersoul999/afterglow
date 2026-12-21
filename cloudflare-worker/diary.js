import { unlockDiary } from "./index.js";

// 独立入口仅处理日记，站长身份由原登录服务确认。
export default {
	async fetch(request, env) {
		const url = new URL(request.url);
		// 只升级页面导航。明文提交的口令不能通过重定向重放。
		if (url.origin === "http://jojocode.cn" && /^\/moments(?:\/|$)/.test(url.pathname)) {
			if (request.method !== "GET" && request.method !== "HEAD")
				return new Response(null, { status: 405 });
			url.protocol = "https:";
			return Response.redirect(url.href, 308);
		}
		if (url.origin !== "https://jojocode.cn" || url.pathname !== "/api/private/diary")
			return new Response(null, {status: 404});
		if (request.method !== "POST") return new Response(null, {status: 405});
		if (!env.DIARY_AUTH || !env.DIARY_VERIFIER || !env.DIARY_TOTAL)
			return new Response(null, {status: 503});
		return unlockDiary(request, env);
	},
};
