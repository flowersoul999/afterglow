import assert from "node:assert/strict";
import test from "node:test";
import { recallAnswer } from "./interview-recall.ts";

test("提取快速背诵正文，跳过导图和重复的一句话摘要", () => {
	assert.equal(
		recallAnswer(
			"## 🔥 快速背诵\n\n用**栈**匹配括号。\n\n> **一句话**：用栈。\n\n## 导图\n其他",
			"摘要",
		),
		"用栈匹配括号。",
	);
});

test("没有速记段落时使用摘要", () => {
	assert.equal(recallAnswer(undefined, "摘要"), "摘要");
});
