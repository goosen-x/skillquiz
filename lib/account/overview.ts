import { PLANNED_SLUGS } from '@/content/quizzes/slugs'
import type { HistoryEntry } from './types'

export interface QuizHistory<E extends HistoryEntry> {
	quiz: string
	/** Сначала новые, без даты в конце */
	attempts: E[]
}

const onSite = new Set<string>(PLANNED_SLUGS)

/** Пройденные тесты. Снятый с сайта тест в счёт не идёт: открыть его уже нельзя */
export const passedQuizzes = (entries: HistoryEntry[]) =>
	new Set(entries.map(e => e.quiz).filter(slug => onSite.has(slug)))

const newestFirst = (a: HistoryEntry, b: HistoryEntry) => (b.at ?? 0) - (a.at ?? 0)

/** Прохождения по тестам: первым идёт тест, который прошли последним */
export function groupByQuiz<E extends HistoryEntry>(entries: E[]): QuizHistory<E>[] {
	const groups = new Map<string, E[]>()
	for (const e of [...entries].sort(newestFirst)) groups.set(e.quiz, [...(groups.get(e.quiz) ?? []), e])
	return [...groups].map(([quiz, attempts]) => ({ quiz, attempts }))
}

/**
 * Что пройти дальше: сначала похожие на последние пройденные, потом тесты для начала.
 * related и starters это слаги, готовые списки приходят с сервера.
 */
export function pickNext(
	entries: HistoryEntry[],
	related: Record<string, string[]>,
	starters: string[],
	limit = 4
): string[] {
	const passed = new Set(entries.map(e => e.quiz))
	const queue = [...groupByQuiz(entries).flatMap(g => related[g.quiz] ?? []), ...starters]
	return [...new Set(queue)].filter(slug => !passed.has(slug)).slice(0, limit)
}
