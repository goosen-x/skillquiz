import { test, expect } from '@playwright/test'
import { readdirSync } from 'fs'
import { CATEGORY_IDS } from '../lib/quiz/categories'
import { expectNoBadText, expectNoHorizontalScroll, prepare, press, shot } from './helpers'

const posts = readdirSync('_posts').filter(f => f.endsWith('.md')).map(f => f.replace(/\.md$/, ''))

const PAGES: Array<[string, string]> = [
	['home', '/'],
	['catalog', '/tests'],
	...CATEGORY_IDS.map(c => [`category-${c}`, `/tests/category/${c}`] as [string, string]),
	['blog', '/blog'],
	...posts.map(p => [`post-${p}`, `/blog/${p}`] as [string, string]),
	['about', '/about'],
	['contact', '/contact'],
	['privacy', '/privacy'],
	['terms', '/terms']
]

for (const [name, path] of PAGES) {
	test(`страница ${path}`, async ({ page }, info) => {
		const errors = await prepare(page)
		const res = await page.goto(path)
		expect(res?.status()).toBe(200)
		await expect(page.locator('h1')).toHaveCount(1)
		await expect(page.locator('header[data-site-header]')).toBeVisible()
		await expect(page.locator('footer')).toBeVisible()
		const title = await page.title()
		expect(title.length).toBeGreaterThan(10)
		expect(await page.locator('link[rel="canonical"]').getAttribute('href')).toContain('https://skillquiz.ru')
		// Картинка для соцсетей должна быть у каждой страницы: openGraph страницы легко затирает общую
		await expect(page.locator('meta[property="og:image"]').first()).toHaveAttribute('content', /opengraph-image/)
		await expectNoBadText(page)
		await expectNoHorizontalScroll(page)
		await page.screenshot({ path: shot(info, name) })
		expect(errors, errors.join('\n')).toEqual([])
	})
}

test('сайдбары: разделы у теста, тесты у статьи', async ({ page }, info) => {
	await prepare(page)
	await page.goto('/tests/stress-level')
	const nav = page.getByRole('navigation', { name: 'Все тесты по разделам' })
	if (info.project.name !== 'desktop') {
		await expect(nav).toBeHidden()
		return
	}
	await expect(nav.locator('[aria-current="page"]')).toHaveText('Уровень стресса')
	// Меню на месте и на вопросах, и в результате, в одной и той же точке
	const x = (await nav.boundingBox())?.x
	await page.getByRole('button', { name: 'Начать тест' }).click()
	await expect(page.getByTestId('quiz-question')).toBeVisible()
	await expect(nav).toBeVisible()
	expect((await nav.boundingBox())?.x).toBe(x)
	await page.goto('/tests/stress-level/result/a' + '2'.repeat(25))
	await expect(nav).toBeVisible()
	expect((await nav.boundingBox())?.x).toBe(x)
	await nav.getByText('Отношения', { exact: true }).click()
	await nav.getByRole('link', { name: 'Язык любви' }).click()
	await expect(page).toHaveURL(/\/tests\/love-language$/)
	await page.goto(`/blog/${posts[0]}`)
	await expect(page.getByRole('region', { name: 'Тесты из статьи' })).toBeVisible()
})

test('404 для несуществующей страницы', async ({ page }, info) => {
	const errors = await prepare(page)
	const res = await page.goto('/net-takoy-stranicy')
	expect(res?.status()).toBe(404)
	await expect(page.locator('h1')).toHaveText('Такой страницы нет')
	await expectNoHorizontalScroll(page)
	await page.screenshot({ path: shot(info, '404') })
	expect((await page.goto('/tests/net-takogo-testa'))?.status()).toBe(404)
	expect((await page.goto('/tests/stress-level/result/zzz'))?.status()).toBe(404)
	expect(errors.filter(e => !e.includes('404'))).toEqual([])
})

test('меню и поиск по каталогу', async ({ page }, info) => {
	await prepare(page)
	await page.goto('/tests')
	await page.getByLabel('Поиск по тестам').fill('стресс')
	await expect(page.locator('a[href="/tests/stress-level"]').first()).toBeVisible()
	if (info.project.use.isMobile) {
		await press(info, page.getByLabel('Открыть меню'))
		await expect(page.getByRole('navigation', { name: 'Мобильная навигация' })).toBeVisible()
		await page.screenshot({ path: shot(info, 'menu') })
		await press(info, page.getByRole('link', { name: 'Блог' }).last())
		await expect(page).toHaveURL(/\/blog$/)
	}
})

test('служебные файлы SEO', async ({ request }) => {
	const sitemap = await request.get('/sitemap.xml')
	expect(sitemap.status()).toBe(200)
	const xml = await sitemap.text()
	expect(xml).toContain('https://skillquiz.ru/tests/stress-level')
	expect(xml).toContain('https://skillquiz.ru/blog/')
	const robots = await (await request.get('/robots.txt')).text()
	expect(robots).toContain('Sitemap: https://skillquiz.ru/sitemap.xml')
	expect((await request.get('/rss.xml')).headers()['content-type']).toContain('rss')
	expect(await (await request.get('/llms.txt')).text()).toContain('# SkillQuiz')
	const og = await request.get('/tests/stress-level/opengraph-image')
	expect(og.status()).toBe(200)
	expect(og.headers()['content-type']).toContain('image/png')
	const res = await request.get('/tests/stress-level/result/a' + '2'.repeat(25) + '/opengraph-image')
	expect(res.status()).toBe(200)
})

test('каталог: подсветка переходит между рядами, подписи остаются на месте', async ({ page }, info) => {
	const errors = await prepare(page)
	await page.emulateMedia({ reducedMotion: 'no-preference' })
	await page.goto('/tests')
	const nav = page.getByRole('navigation', { name: 'Разделы тестов' })
	const links = nav.getByRole('link')
	await expect(links).toHaveCount(8)
	await page.evaluate(() => document.fonts.ready)
	const positions = () => links.evaluateAll(items => (items as HTMLElement[]).map(el => [el.offsetLeft, el.offsetTop, el.offsetWidth, el.offsetHeight]))
	const before = await positions()
	await press(info, nav.getByRole('link', { name: /Привычки/ }))
	await expect(nav.locator('[aria-current="page"]')).toHaveAttribute('href', '/tests/category/productivity')
	await expect(nav.locator('[data-sliding]')).toHaveCount(0)
	expect(await positions()).toEqual(before)
	await page.emulateMedia({ reducedMotion: 'reduce' })
	await press(info, nav.getByRole('link', { name: /Личность/ }))
	await expect(nav.locator('[aria-current="page"]')).toHaveAttribute('href', '/tests/category/personality')
	await expect(nav.locator('.catalog-highlight')).toBeHidden()
	await page.goBack()
	await expect(nav.locator('[aria-current="page"]')).toHaveAttribute('href', '/tests/category/productivity')
	expect(await positions()).toEqual(before)
	expect(errors).toEqual([])
})

test('каталог: заголовок перетекает при смене раздела и очищается после', async ({ page }, info) => {
	const errors = await prepare(page)
	await page.emulateMedia({ reducedMotion: 'no-preference' })
	await page.goto('/tests')
	const title = page.locator('[data-catalog-title]')
	const ghost = title.locator('> [aria-hidden="true"]').first()
	await expect(ghost).toHaveText('')
	// Записываем всё, что появлялось в слое прошлого заголовка: сама анимация длится 0,6 с
	await page.evaluate(() => {
		const w = window as unknown as { seen: string[] }
		w.seen = []
		new MutationObserver(() => {
			const text = document.querySelector('[data-catalog-title] > [aria-hidden="true"]')?.textContent
			if (text) w.seen.push(text)
		}).observe(document.body, { childList: true, subtree: true, characterData: true })
	})
	const nav = page.getByRole('navigation', { name: 'Разделы тестов' })
	await press(info, nav.getByRole('link', { name: /Привычки/ }))
	await expect(page.locator('h1')).not.toHaveText('Все тесты')
	await expect(ghost).toHaveText('')
	await expect(title).not.toHaveAttribute('style', /filter/)
	expect(await page.evaluate(() => (window as unknown as { seen: string[] }).seen)).toContain('Все тесты')
	await expect(page.locator('h1')).toHaveCount(1)
	expect(errors).toEqual([])
})

test('переход между страницами: шапка на месте, новая страница открыта сверху', async ({ page }, info) => {
	const errors = await prepare(page)
	await page.emulateMedia({ reducedMotion: 'no-preference' })
	await page.goto('/blog')
	// Имена анимаций перехода по кадрам: сам переход длится 0,4 с
	await page.evaluate(() => {
		const w = window as unknown as { seen: string[] }
		w.seen = []
		const tick = () => {
			for (const a of document.getAnimations()) if (a instanceof CSSAnimation) w.seen.push(a.animationName)
			requestAnimationFrame(tick)
		}
		tick()
	})
	await page.evaluate(() => window.scrollTo({ top: 300, behavior: 'instant' }))
	await press(info, page.locator('main a[href^="/blog/"]').first())
	await expect(page).toHaveURL(/\/blog\/.+/)
	await expect(page.locator('h1')).toHaveCount(1)
	await expect.poll(() => page.evaluate(() => (window as unknown as { seen: string[] }).seen)).toContain('page-in')
	await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0)
	await expect(page.locator('[data-site-header]')).toBeInViewport()
	await page.goBack()
	await expect(page.locator('h1')).toHaveText('Блог')
	expect(errors).toEqual([])
})
