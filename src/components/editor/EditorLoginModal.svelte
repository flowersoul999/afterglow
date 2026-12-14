<script lang="ts">
/**
 * GitHub 登录弹窗（所有人都能登）
 *
 * 复用站内既有的 `.privacy-modal` 骨架（dialog + overlay + panel），
 * 只补自己的内层样式，避免再造一套弹窗壳。
 *
 * 登录走 GitHub OAuth：点按钮 → 整页跳到 GitHub 授权页 → 回跳本页。
 * 这里**不收任何凭据**，客户端也拿不到 token —— 换 token 都在 Cloudflare
 * Worker 里做，token 存进 HttpOnly Cookie。
 *
 * 2026-11-26 起对所有人开放：普通访客登录只为在留言板留个 GitHub 身份；
 * 「是不是站长」由 Worker 比对 GitHub 账号名后写进 session，前端只读结果。
 */
import { Github, X } from "lucide-svelte";
import Key from "@/i18n/i18nKey";
import { i18n } from "@/i18n/translation";
import { editor } from "@/utils/editor/editor-store";
import { editorUi } from "@/utils/editor/editor-ui";

let dialog: HTMLDialogElement | null = $state(null);

const checking = $derived($editor.status === "checking");

function syncDialog(open: boolean): void {
	if (!dialog) return;
	if (open && !dialog.open) {
		dialog.showModal();
		document.body.style.overflow = "hidden";
	} else if (!open && dialog.open) {
		dialog.close();
	}
}

$effect(() => {
	syncDialog($editorUi.loginOpen);
});

function close(): void {
	editorUi.closeLogin();
	document.body.style.overflow = "";
}

async function startLogin(): Promise<void> {
	// 探测失败时 store 会把原因写进 error，这里不用自己管状态
	await editor.startLogin();
}
</script>

<dialog
	bind:this={dialog}
	class="privacy-modal editor-login"
	aria-labelledby="editor-login-title"
	aria-describedby="editor-login-desc editor-login-scope"
	onclose={() => {
		editorUi.closeLogin();
		document.body.style.overflow = "";
	}}
	oncancel={(event) => {
		event.preventDefault();
		close();
	}}
>
	<div
		class="privacy-overlay"
		role="button"
		tabindex="-1"
		onclick={close}
		onkeydown={(event) => {
			if (event.key === "Enter" || event.key === " ") close();
		}}
	></div>

	<div class="editor-login__panel">
		<div class="editor-login__scene">
			<button class="editor-login__close" type="button" onclick={close} aria-label="关闭">
				<X size={18} aria-hidden="true" />
			</button>
		</div>
		<div class="editor-login__body">
			<h2 id="editor-login-title">{i18n(Key.loginWelcome)}</h2>
			<p id="editor-login-desc">{$editorUi.loginHint || i18n(Key.loginEveryone)}</p>
			<button
				type="button"
				class="editor-login__submit"
				disabled={checking}
				onclick={() => void startLogin()}
			>
				<Github size={19} aria-hidden="true" />
				<span>{checking ? "正在前往 GitHub…" : "使用 GitHub 登录"}</span>
			</button>
			{#if $editor.error}
				<p class="editor-login__error" role="alert">{$editor.error}</p>
			{/if}
			<p id="editor-login-scope">{i18n(Key.loginScope)}</p>
		</div>
	</div>
</dialog>
