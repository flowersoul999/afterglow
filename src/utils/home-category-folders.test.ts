import assert from "node:assert/strict";
import test from "node:test";
import { pickFolderPosts } from "./home-category-folders.ts";

const posts = [
	{ id: "前端进阶/a", data: { title: "相似前缀不应混入" } },
	{ id: "前端/react/b", data: { title: "子分类文章" } },
	{ id: "前端/c", data: { title: "直接文章" } },
	{ id: "前端/vue/d", data: { title: "另一子分类" } },
	{ id: "无分类文章", data: { title: "无分类" } },
];

test("文件夹包含子分类，排除相似前缀，并保留已有文章顺序", () => {
	assert.deepEqual(
		pickFolderPosts(posts, "前端", "未分类", 2).map((p) => p.id),
		["前端/react/b", "前端/c"],
	);
	assert.equal(posts.length, 5);
});

test("空分类不借用其他分类文章，未分类仅包含根目录文章", () => {
	assert.deepEqual(pickFolderPosts(posts, "后端", "未分类"), []);
	assert.deepEqual(
		pickFolderPosts(posts, "未分类", "未分类").map((p) => p.id),
		["无分类文章"],
	);
});
