import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import test from "node:test";
import { homeDialogue } from "../config/homeDialogueConfig.ts";
import { getDialoguePages } from "./home-dialogue-pages.ts";

test("长台词拆成小段，完整保留字素和标点", () => {
	for (const node of Object.values(homeDialogue)) {
		const pages = getDialoguePages(node.text);
		assert.equal(pages.join(""), node.text);
		assert.ok(pages.every((page) => [...page].length <= 33));
		assert.ok(pages.every((page) => !/^[，。！？；：、]/u.test(page)));
	}
	assert.deepEqual(getDialoguePages("你好👨‍👩‍👧‍👦，先坐一会儿。"), [
		"你好👨‍👩‍👧‍👦，先坐一会儿。",
	]);
});

test("所有回答都有有效去向，所有对话都能从欢迎页到达", () => {
	const visited = new Set<string>();
	const visit = (id: string) => {
		if (visited.has(id)) return;
		const node = homeDialogue[id];
		assert.ok(node, `不存在的对话：${id}`);
		visited.add(id);
		assert.ok(node.text.trim());
		assert.ok(node.choices.length >= 2 && node.choices.length <= 3);
		for (const choice of node.choices) {
			assert.ok(choice.label.trim());
			if (choice.target) visit(choice.target);
			else {
				assert.ok(choice.href);
				assert.match(choice.href, /^\/(?!\/)/);
				const route = choice.href.replace(/\/$/, "");
				assert.ok(
					existsSync(`src/pages${route}.astro`) ||
						existsSync(`src/pages${route}/index.astro`) ||
						(route === "/posts" &&
							existsSync("src/pages/posts/[...page].astro")),
					`不存在的页面：${choice.href}`,
				);
			}
		}
	};
	visit("welcome");
	assert.equal(visited.size, Object.keys(homeDialogue).length);
	assert.ok(visited.size >= 30);
});

test("三个彩蛋均可发现且可以继续对话或离开", () => {
	const secrets = Object.values(homeDialogue).filter((node) => node.secret);
	assert.equal(secrets.length, 3);
	assert.equal(new Set(secrets.map((node) => node.secret)).size, 3);
	for (const secret of secrets) {
		assert.ok(secret.choices.some((choice) => "target" in choice));
	}
});
