import { readdirSync } from 'fs'
import { describe, expect, it } from 'vitest'
import { QUIZZES } from '@/content/quizzes'
import { CATEGORIES, CATEGORY_IDS } from '@/lib/quiz/categories'
import { CATEGORY_TEXTS } from '@/lib/quiz/category-texts'

const slugs = QUIZZES.map(q => q.slug)
const posts = readdirSync('_posts').map(f => f.replace(/\.md$/, ''))
const texts = CATEGORY_IDS.map(id => CATEGORY_TEXTS[id])

const strings = (v: unknown): string[] =>
	typeof v === 'string' ? [v] : v && typeof v === 'object' ? Object.values(v).flatMap(strings) : []

describe('тексты разделов', () => {
	for (const id of CATEGORY_IDS) {
		const t = CATEGORY_TEXTS[id]
		it(`${id}: в подборе каждый тест раздела ровно один раз`, () => {
			const own = QUIZZES.filter(q => q.category === id).map(q => q.slug)
			expect(t.choose.items.map(i => i.slug).sort()).toEqual([...own].sort())
		})

		it(`${id}: ссылки ведут на существующие страницы`, () => {
			const links = strings(t).flatMap(s => [...s.matchAll(/\]\(([^)]+)\)/g)].map(m => m[1]))
			expect(links.length).toBeGreaterThan(5)
			for (const link of links) {
				const [, section, slug] = link.split('/')
				expect(section === 'tests' ? slugs : posts, link).toContain(slug)
			}
			expect(t.next.map(n => n.category)).not.toContain(id)
		})

		it(`${id}: без длинного тире`, () => {
			expect(strings([t, CATEGORIES[id]]).filter(s => s.includes('—'))).toEqual([])
		})
	}

	it('у разделов нет одинаковых заголовков и абзацев', () => {
		const all = texts.flatMap(t => [
			t.heading,
			...t.paragraphs,
			t.choose.heading,
			...t.choose.items.map(i => i.when),
			...t.sections.flatMap(s => [s.heading, ...s.paragraphs]),
			...t.next.map(n => n.text)
		])
		expect(new Set(all).size).toBe(all.length)
	})

	it('на каждый раздел ссылается хотя бы один соседний', () => {
		const linked = new Set(texts.flatMap(t => t.next.map(n => n.category)))
		expect([...linked].sort()).toEqual([...CATEGORY_IDS].sort())
	})
})
