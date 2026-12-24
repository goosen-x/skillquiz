import { describe, expect, it } from 'vitest'
import { QUIZZES } from '@/content/quizzes'
import { withSummaries } from '@/lib/account/summary'
import { encodeAnswers } from '@/lib/quiz/codec'
import { buildResult, resultHeadline } from '@/lib/quiz/engine'

describe('итоги в истории', () => {
	for (const quiz of QUIZZES) {
		it(`${quiz.slug}: совпадает с экраном результата`, () => {
			for (const pick of [0, 1]) {
				const answers = quiz.questions.map((q, i) => (i * 3 + pick) % q.options.length)
				const [row] = withSummaries([{ quiz: quiz.slug, code: encodeAnswers(answers), at: null }])
				const screen = resultHeadline(buildResult(quiz, answers))
				expect(row.summary!.value).toBe(screen.value)
				if (quiz.kind === 'profile') expect(row.summary!.title).toMatch(/^Ярче всего: .+ \d+%, .+ \d+%$/)
				else expect(row.summary!.title).toBe(screen.title)
			}
		})
	}

	it('код, который больше не подходит к тесту, остаётся в списке без итога', () => {
		expect(withSummaries([{ quiz: 'stress-level', code: 'a1', at: 1 }, { quiz: 'net-takogo', code: 'a1', at: 1 }]).map(r => r.summary)).toEqual([null, null])
	})
})
