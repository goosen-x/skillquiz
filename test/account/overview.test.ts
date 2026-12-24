import { describe, expect, it } from 'vitest'
import { groupByQuiz, passedQuizzes, pickNext } from '@/lib/account/overview'

const e = (quiz: string, at: number | null, code = 'a') => ({ quiz, code, at })

describe('обзор истории', () => {
	it('группирует по тестам: последний пройденный первым, без даты в конце', () => {
		const groups = groupByQuiz([e('iq', 1), e('stress-level', 5), e('iq', 9), e('iq', null), e('temperament', null)])
		expect(groups.map(g => g.quiz)).toEqual(['iq', 'stress-level', 'temperament'])
		expect(groups[0].attempts.map(a => a.at)).toEqual([9, 1, null])
	})

	it('снятый с сайта тест не считает', () => {
		expect([...passedQuizzes([e('iq', 1), e('iq', 2), e('net-takogo', 3)])]).toEqual(['iq'])
	})

	it('советует непройденное: похожие на последний тест, потом стартовые, без повторов', () => {
		const related = { iq: ['creativity', 'stress-level'], 'stress-level': ['creativity', 'burnout'] }
		expect(pickNext([e('stress-level', 1), e('iq', 2)], related, ['personality-type', 'iq'])).toEqual([
			'creativity',
			'burnout',
			'personality-type'
		])
		expect(pickNext([], related, ['personality-type', 'iq'])).toEqual(['personality-type', 'iq'])
	})
})
