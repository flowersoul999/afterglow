import assert from "node:assert/strict";
import test from "node:test";
import { selectHandnotes } from "./handnotes.ts";
import { getSidebarPageType } from "./page-type.ts";

test("只收录手记目录及子目录，不混入相似目录和说说", () => {
	const entries = [
		{ id: "手记之外/随笔", data: {} },
		{ id: "手记/近况/十二月", data: {} },
		{ id: "随笔/手记/记录", data: {} },
		{ id: "手记/散步", data: {} },
		{ id: "2026/12/2026-12-11", data: {} },
	];
	assert.deepEqual(
		selectHandnotes(entries).map((entry) => entry.id),
		["手记/近况/十二月", "手记/散步"],
	);
	assert.equal(entries.length, 5);
});

test("草稿不会进入手记列表，空列表正常返回", () => {
	assert.deepEqual(
		selectHandnotes([
			{ id: "手记/草稿", data: { draft: true } },
			{ id: "手记/已发布", data: { draft: false } },
		]).map((entry) => entry.id),
		["手记/已发布"],
	);
	assert.deepEqual(selectHandnotes([]), []);
});

test("手记页与文章正文使用各自的页面类型，避免侧栏切换错误", () => {
	assert.equal(getSidebarPageType("/notes/?page=1#latest"), "handnotes");
	assert.equal(getSidebarPageType("/posts/手记/散步/"), "post");
	assert.equal(getSidebarPageType("/notes-other/"), "other");
});
