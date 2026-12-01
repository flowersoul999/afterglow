export function recallAnswer(
	body: string | undefined,
	fallback: string,
): string {
	const section = body?.match(
		/^## [^\n]*快速背诵[^\n]*\n([\s\S]*?)(?=^## |(?![\s\S]))/m,
	)?.[1];
	return (section?.split(/^>\s*\*?\*?一句话/m)[0].trim() || fallback).replace(
		/\*\*/g,
		"",
	);
}

export interface PracticeTopic {
	name: string;
	groups: {
		name: string;
		url: string;
		cards: { title: string; url: string; prompt: string; answer: string }[];
	}[];
}
