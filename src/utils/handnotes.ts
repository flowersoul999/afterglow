/** 手记仍属文章集合，只按目录边界筛选，保留文章系统已经排好的顺序。 */
export function selectHandnotes<
	T extends { id: string; data: { draft?: boolean } },
>(posts: readonly T[]): T[] {
	return posts.filter(
		(post) => post.id.startsWith("手记/") && post.data.draft !== true,
	);
}
