import { describe, expect, it } from 'vitest'
import { splitLabel } from '@/components/quiz/result/charts'

describe('подписи радара', () => {
	it.each([
		['Благодарность', ['Благодар-', 'ность']],
		['Рекомендуемый', ['Рекомен-', 'дуемый']],
		['Вспыльчивость', ['Вспыльчи-', 'вость']],
		['Художественное', ['Художе-', 'ственное']],
		['Умение отпускать', ['Умение', 'отпускать']],
		['Доверие', ['Доверие']]
	])('%s', (label, lines) => {
		expect(splitLabel(label)).toEqual(lines)
	})
})
