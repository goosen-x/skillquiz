import { test, expect } from '@playwright/test'
import { readdirSync } from 'fs'
import { CATEGORY_IDS } from '../lib/quiz/categories'
import { expectNoBadText, expectNoHorizontalScroll, prepare, press, shot, SITE_URL } from './helpers'

const posts = readdirSync('_posts').filter(f => f.endsWith('.md')).map(f => f.replace(/\.md$/, ''))

const PAGES: Array<[string, string]> = [
	['home', '/'],
	['catalog', '/tests'],
	...CATEGORY_IDS.map(c => [`category-${c}`, `/tests/category/${c}`] as [string, string]),
	['blog', '/blog'],
	...posts.map(p => [`post-${p}`, `/blog/${p}`] as [string, string]),
	['about', '/about'],
	['contact', '/contact'],
	['account', '/account'],
	['sitemap', '/sitemap'],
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
		if (path === '/blog') {
			const covers = page.locator('main a[href^="/blog/"] img')
			await expect(covers).toHaveCount(posts.length)
			await covers.first().evaluate((img: HTMLImageElement) => img.decode())
		}
		if (path.startsWith('/blog/')) {
			const article = page.getByRole('article')
			await article.locator('img').first().evaluate((img: HTMLImageElement) => img.decode())
			await expect(article.getByRole('link', { name: 'Пройти тест' }).first()).toBeVisible()
		}
		const title = await page.title()
		expect(title.length).toBeGreaterThan(10)
		expect(await page.locator('link[rel="canonical"]').getAttribute('href')).toContain(SITE_URL)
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

test('форма заявки: телефон уходит с заявкой, но в разметке его нет', async ({ page }, info) => {
	await prepare(page)
	let sent: Record<string, unknown> = {}
	await page.route('**/api/lead', route => {
		sent = route.request().postDataJSON()
		return route.fulfill({ json: { ok: true } })
	})
	await page.goto('/')
	const form = page.locator('form').filter({ has: page.getByLabel('Телефон') })
	await expect(form).toHaveClass(/ym-hide-content/)
	await form.getByLabel('Имя').fill('Анна')
	await form.getByLabel('Телефон').pressSequentially('9161234567')
	await expect(form.getByLabel('Телефон')).toHaveValue('(916) 123-45-67')
	// Вебвизор записывает атрибуты даже у скрытых полей, прячет он только само поле телефона
	const leaks = await form.evaluate(
		el =>
			[...el.querySelectorAll('*:not([type=tel])')].filter(node =>
				[...node.attributes].some(({ value }) => value.replace(/\D/g, '').includes('9161234567'))
			).length
	)
	expect(leaks).toBe(0)
	await press(info, form.locator('label[for="lead-agree"]').first())
	await press(info, form.getByRole('button', { name: 'Оставить заявку' }))
	await expect(page.getByText('Заявка отправлена')).toBeVisible()
	expect(sent).toMatchObject({ name: 'Анна', phone: '+79161234567', agree: true })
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

test('карта сайта в подвале содержит все страницы из XML', async ({ page, request }) => {
	await prepare(page)
	await page.goto('/')
	await page.locator('footer').getByRole('link', { name: 'Карта сайта' }).click()
	await expect(page).toHaveURL(/\/sitemap$/)
	const xml = await (await request.get('/sitemap.xml')).text()
	const urls = Array.from(xml.matchAll(/<loc>([^<]+)<\/loc>/g), m => new URL(m[1]).pathname)
	const links = await page.locator('main a[href]').evaluateAll(items =>
		items.map(item => item.getAttribute('href')).filter(href => href !== '/sitemap.xml')
	)
	expect(new Set(urls).size).toBe(urls.length)
	expect([...links, '/sitemap'].sort()).toEqual(urls.sort())
	expect(xml).not.toMatch(/\/result\/|\/catalog-lab|\/anchor-lab/)
})

test('оглавление статьи ведёт к разделу под шапкой', async ({ page }, info) => {
	const errors = await prepare(page)
	await page.emulateMedia({ reducedMotion: 'reduce' })
	await page.goto('/blog/kak-ne-otvechat-na-rabochie-soobshcheniya-vecherom')
	const nav = page.getByRole('navigation', { name: 'Оглавление' })
	const headings = page.locator('article h2[id^="section-"]')
	await expect(nav.getByRole('link')).toHaveText(await headings.allTextContents())
	await expect(nav.locator('[aria-current="location"]')).toHaveCount(1)
	const link = nav.getByRole('link').nth(1)
	await press(info, link)
	await expect(page).toHaveURL(/#section-2$/)
	await expect(headings.nth(1)).toBeFocused()
	await expect.poll(() => headings.nth(1).evaluate(h => Math.round(h.getBoundingClientRect().top))).toBe(88)
	await expect(link).toHaveAttribute('aria-current', 'location')
	await page.reload()
	await expect(link).toHaveAttribute('aria-current', 'location')
	await expect(headings.nth(1)).toBeInViewport()
	expect(errors).toEqual([])
})

test('блог сохраняет рубрику и сбрасывает пустой поиск', async ({ page }, info) => {
	const errors = await prepare(page)
	await page.goto('/blog')
	const cards = page.locator('main a[href^="/blog/"]')
	await expect(cards).toHaveCount(posts.length)
	const filters = page.getByRole('navigation', { name: 'Рубрики блога' })
	await press(info, filters.getByRole('button', { name: /Финансы/ }))
	await expect(page).toHaveURL(/category=finance/)
	await page.reload()
	await expect(filters.getByRole('button', { name: /Финансы/ })).toHaveAttribute('aria-pressed', 'true')
	await page.getByRole('searchbox').fill('На сколько месяцев хватит')
	await expect(cards).toHaveCount(1)
	await expect(cards).toHaveAttribute('href', '/blog/na-skolko-hvatit-finansovoy-podushki')
	await page.getByRole('searchbox').fill('несуществующаястатья')
	await press(info, page.getByRole('button', { name: 'Сбросить фильтры' }))
	await expect(cards).toHaveCount(posts.length)
	await expect(page).toHaveURL(/\/blog$/)
	expect(errors).toEqual([])
})

test('служебные файлы SEO', async ({ request }) => {
	const sitemap = await request.get('/sitemap.xml')
	expect(sitemap.status()).toBe(200)
	const xml = await sitemap.text()
	expect(xml).toContain(`${SITE_URL}/tests/stress-level`)
	expect(xml).toContain(`${SITE_URL}/blog/`)
	const robots = await (await request.get('/robots.txt')).text()
	// Превью закрыто от поисковиков в nginx: иначе в поиске появится вторая копия сайта
	if (SITE_URL.includes('//preview.')) expect(robots.trim()).toBe('User-agent: *\nDisallow: /')
	else expect(robots).toContain(`Sitemap: ${SITE_URL}/sitemap.xml`)
	const feed = await request.get('/rss.xml')
	expect(feed.headers()['content-type']).toContain('rss')
	const rss = await feed.text()
	for (const slug of posts) {
		const url = `${SITE_URL}/blog/${slug}`
		expect(xml).toContain(`<loc>${url}</loc>`)
		expect(rss).toContain(`<link>${url}</link>`)
	}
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
	const positions = () => links.evaluateAll((items: HTMLAnchorElement[]) =>
		items.map(el => [el.offsetLeft, el.offsetTop, el.offsetWidth, el.offsetHeight]))
	const marker = nav.locator('[data-category-marker]')
	const active = nav.locator('a[aria-current="page"]')
	const aligned = async () => {
		await expect.poll(() => marker.boundingBox()).toEqual(await active.boundingBox())
	}
	await aligned()
	const transitions = await marker.evaluateHandle(el => {
		const properties: string[] = []
		el.addEventListener('transitionrun', event => properties.push((event as TransitionEvent).propertyName))
		return properties
	})
	const before = await positions()
	await press(info, nav.getByRole('link', { name: /Привычки/ }))
	await expect(nav.locator('[aria-current="page"]')).toHaveAttribute('href', '/tests/category/productivity')
	await aligned()
	const moves = await transitions.jsonValue()
	expect(moves).toContain('top')
	expect(await positions()).toEqual(before)
	await page.emulateMedia({ reducedMotion: 'reduce' })
	await press(info, nav.getByRole('link', { name: /Личность/ }))
	await expect(nav.locator('[aria-current="page"]')).toHaveAttribute('href', '/tests/category/personality')
	await aligned()
	expect(await transitions.jsonValue()).toEqual(moves)
	await page.goBack()
	await expect(active).toHaveAttribute('href', '/tests/category/productivity')
	await aligned()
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

test('главная: при смене слов заголовок и кнопки не сдвигаются', async ({ page }) => {
	const errors = await prepare(page)
	await page.emulateMedia({ reducedMotion: 'no-preference' })
	await page.goto('/')
	await page.evaluate(() => document.fonts.ready)
	const morph = page.locator('.home-heading [data-slot="text-morph"]')
	await expect(morph).toHaveAttribute('data-variant', 'liquid')
	const bounds = () => page.locator('.home-heading, .home-heading > *, .home-heading + p, main section a[href="/tests"]').evaluateAll(nodes =>
		nodes.map(node => {
			const { x, y, width, height } = node.getBoundingClientRect()
			return [x, y, width, height]
		})
	)
	const before = await bounds()
	// Начало, середина и конец перехода от «стресс» к «привязанность».
	for (const time of [4400, 6150, 6600]) {
		await morph.evaluate((node, ms) => {
			for (const animation of node.getAnimations({ subtree: true })) {
				animation.pause()
				animation.currentTime = ms
			}
		}, time)
		expect(await bounds()).toEqual(before)
	}
	await expect(morph.getByText('привязанность', { exact: true })).toHaveCSS('opacity', '1')
	expect(errors).toEqual([])
})
