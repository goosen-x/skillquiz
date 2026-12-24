/** Незаконченный тест в браузере: ответы и вопрос, на котором остановились */
export interface Progress {
	v: 1
	answers: Array<number | null>
	index: number
	startedAt: number
}

const PREFIX = 'sq:progress:'
export const progressKey = (slug: string) => PREFIX + slug

export function readProgress(slug: string, total: number): Progress | null {
	try {
		const raw = localStorage.getItem(progressKey(slug))
		if (!raw) return null
		const p = JSON.parse(raw) as Progress
		if (p.v !== 1 || !Array.isArray(p.answers) || p.answers.length !== total) return null
		if (!p.answers.some(a => a !== null)) return null
		return { ...p, index: Math.min(Math.max(0, p.index), total - 1) }
	} catch {
		return null
	}
}
