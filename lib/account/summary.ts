import { z } from 'zod'
import { getQuiz } from '@/lib/quiz/catalog'
import { decodeAnswers } from '@/lib/quiz/codec'
import {
	formatNumber,
	scoreCalculator,
	scoreIndex,
	scoreKnowledge,
	scoreLevel,
	scoreProfile,
	scoreTypology
} from '@/lib/quiz/engine'
import type { Answers, AnyQuiz } from '@/lib/quiz/types'
import { MAX_ENTRIES, type HistoryEntry, type HistoryRow, type ResultSummary } from './types'

/** Прохождения из браузера: форма запроса */
export const entrySchema = z.object({
	quiz: z.string().max(60),
	code: z.string().max(100),
	at: z.number().int().nullable()
})
/** Длину проверяем до элементов: иначе zod копит по ошибке на каждый элемент огромного списка */
export const entriesSchema = z.array(z.unknown()).max(MAX_ENTRIES).pipe(z.array(entrySchema))

const FIRST_DAY = Date.UTC(2025, 0, 1)

/** Оставляет то, что можно сохранить: тест есть, код к нему подходит, дата похожа на правду */
export function validEntries(items: HistoryEntry[]): HistoryEntry[] {
	const now = Date.now()
	return items
		.filter(({ quiz, code }) => {
			const q = getQuiz(quiz)
			return q !== undefined && decodeAnswers(q, code) !== null
		})
		.map(({ quiz, code, at }) => ({
			quiz,
			code,
			at: at === null || at < FIRST_DAY ? null : Math.min(at, now)
		}))
}

/** Итог одной строкой. Считаем напрямую, без buildResult: тот собирает весь экран результата */
function summarize(quiz: AnyQuiz, answers: Answers): ResultSummary {
	switch (quiz.kind) {
		case 'level': {
			const s = scoreLevel(quiz, answers)
			return { title: s.band.title, value: `${s.score} из ${s.max}`, percent: Math.round(s.percent) }
		}
		case 'index': {
			const s = scoreIndex(quiz, answers)
			const percent = Math.round(s.overall)
			return { title: s.band.title, value: `${percent}%`, percent }
		}
		case 'profile': {
			const top = scoreProfile(quiz, answers)
				.scales.sort((a, b) => b.percent - a.percent)
				.slice(0, 2)
				.map(s => `${quiz.scales[s.id].label.toLowerCase()} ${Math.round(s.percent)}%`)
			return { title: `Ярче всего: ${top.join(', ')}`, value: null, percent: null }
		}
		case 'typology':
			return { title: quiz.types[scoreTypology(quiz, answers).primary.id].title, value: null, percent: null }
		case 'knowledge': {
			const s = scoreKnowledge(quiz, answers)
			return { title: s.band.title, value: `${s.correct} из ${s.total}`, percent: Math.round(s.percent) }
		}
		case 'calculator': {
			const s = scoreCalculator(quiz, answers)
			const value = `${formatNumber(s.value, quiz.metric.digits)} ${quiz.metric.unit}`.trim()
			return { title: s.band.title, value, percent: null }
		}
	}
}

export function withSummaries(items: HistoryEntry[]): HistoryRow[] {
	return items.map(item => {
		const quiz = getQuiz(item.quiz)
		const answers = quiz ? decodeAnswers(quiz, item.code) : null
		return { ...item, summary: quiz && answers ? summarize(quiz, answers) : null }
	})
}
