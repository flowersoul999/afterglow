/** 沿用调用方的排序，包含子目录但不将相似前缀混入同一分类。 */
export function pickFolderPosts<T extends { id: string }>(
	posts: readonly T[],
	category: string,
	uncategorized: string,
	limit = 3,
): T[] {
	return posts
		.filter((post) => {
			const id = post.id.replace(/\\/g, "/");
			return category === uncategorized
				? !id.includes("/")
				: id.startsWith(`${category}/`);
		})
		.slice(0, Math.max(0, limit));
}
