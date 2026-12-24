import { describe, expect, it } from 'vitest'
import iq from '@/content/quizzes/iq'
import { rotateCubes, type Cube, type Figure } from '@/lib/quiz/figures'

const STEPS = ['', 'x', 'xx', 'xxx', 'y', 'yyy']
const TURNS = STEPS.flatMap(a => ['', 'z', 'zz', 'zzz'].map(b => a + b))
const cubesKey = (c: Cube[]) => c.map(q => q.join('')).sort().join()

/** Одинаковый ключ у фигур, которые совпадают после поворота (но не отражения) */
function shapeKey(f: Figure): string {
	if (f.type === 'flat') {
		const flat = f.cells.map(([x, y]): Cube => [x, y, 0])
		return ['', 'z', 'zz', 'zzz'].map(t => cubesKey(rotateCubes(flat, t))).sort()[0]
	}
	if (f.type === 'cubes') return TURNS.map(t => cubesKey(rotateCubes(f.cubes, t))).sort()[0]
	throw new Error('не фигура для вращения')
}

/** Как фигура выглядит на экране: две одинаковые картинки среди вариантов недопустимы */
function lookKey(f: Figure): string {
	if (f.type === 'cubes') return cubesKey(f.cubes)
	if (f.type !== 'flat') return JSON.stringify(f)
	const mid = [0, 1].map(i => Math.max(...f.cells.map(c => c[i])) / 2)
	const a = (f.turn * Math.PI) / 180
	return f.cells
		.map(([x, y]) => [x - mid[0], y - mid[1]])
		.map(([x, y]) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)].map(v => (v + 9).toFixed(2)).join())
		.sort()
		.join(' ')
}

describe('тест на IQ', () => {
	it('30 заданий, верные ответы не стоят на одном месте', () => {
		expect(iq.questions).toHaveLength(30)
		const places = [0, 1, 2, 3, 4, 5].map(i => iq.questions.filter(q => q.correct === i).length)
		expect(Math.max(...places)).toBeLessThanOrEqual(8)
		expect(Math.min(...places)).toBeGreaterThan(0)
	})

	it('24 разных поворота в проверке', () => {
		const cube: Cube[] = [[0, 0, 0], [1, 0, 0], [2, 0, 0], [2, 1, 0], [2, 1, 1]]
		expect(new Set(TURNS.map(t => cubesKey(rotateCubes(cube, t)))).size).toBe(24)
	})

	iq.questions.forEach((q, i) => {
		it(`задание ${i + 1}: варианты различаются`, () => {
			expect(new Set(q.options).size).toBe(q.options.length)
			if (!('optionFigures' in q) || !q.optionFigures) return
			expect(q.optionFigures).toHaveLength(q.options.length)
			expect(new Set(q.optionFigures.map(lookKey)).size).toBe(q.options.length)
		})

		if (q.topic === 'spatial') {
			it(`задание ${i + 1}: поворотом получается только верный вариант`, () => {
				const { figure, optionFigures } = q as { figure: Figure; optionFigures: Figure[] }
				const sample = shapeKey(figure)
				const same = optionFigures.map((f, n) => (shapeKey(f) === sample ? n : -1)).filter(n => n >= 0)
				expect(same).toEqual([q.correct])
				expect(lookKey(optionFigures[q.correct])).not.toBe(lookKey(figure))
			})
		}
	})
})
