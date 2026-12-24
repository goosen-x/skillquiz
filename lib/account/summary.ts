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
const DAY = 24 * 60 * 60_000

/**
 * Оставляет то, что можно сохранить: тест есть, код похож на настоящий, дата похожа на правду.
 * Если вопросы в тесте с тех пор изменились, запись остаётся без итога, а не пропадает при входе
 */
export function validEntries(items: HistoryEntry[]): HistoryEntry[] {
	const now = Date.now()
	return items
		.filter(({ quiz, code }) => getQuiz(quiz) !== undefined && /^a[0-9a-z]+$/.test(code))
		.map(({ quiz, code, at }) => ({
			quiz,
			code,
			// Часы на устройстве могут спешить. Дату не поправляем: иначе повторная отправка станет второй попыткой
			at: at === null || at < FIRST_DAY || at > now + DAY ? null : at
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
