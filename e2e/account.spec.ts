import { test, expect, type Page } from '@playwright/test'
import { expectNoBadText, expectNoHorizontalScroll, prepare, press, shot } from './helpers'

const code = (answer: number, questions = 25) => 'a' + String(answer).repeat(questions)
const DAY = 24 * 60 * 60_000

/** Кладёт в браузер историю, как будто тесты уже пройдены */
async function withHistory(page: Page, entries: unknown[], extra: Record<string, string> = {}) {
	await page.addInitScript(
		([history, rest]) => {
			// Скрипт выполняется при каждой загрузке: второй раз историю не возвращаем
			if (sessionStorage.getItem('seeded')) return
			sessionStorage.setItem('seeded', '1')
			if (history.length) localStorage.setItem('sq:history', JSON.stringify(history))
			for (const [key, value] of Object.entries(rest)) localStorage.setItem(key, value)
		},
		[entries, extra] as const
	)
}

/** Вход есть не на каждом сервере, поэтому его ответы подставляем */
async function mockAccount(page: Page, state: { login: boolean; signedIn: boolean }) {
	await page.route('**/api/account', route => route.fulfill({ json: state }))
}

test('кабинет: пустой', async ({ page }, info) => {
	const errors = await prepare(page)
	await mockAccount(page, { login: false, signedIn: false })
	await page.goto('/account')
	await expect(page.locator('h1')).toHaveText('Личный кабинет')
	await expect(page.getByRole('heading', { name: 'Здесь появятся ваши результаты' })).toBeVisible()
	await expect(page.getByRole('heading', { name: 'С чего начать' })).toBeVisible()
	// В записи Вебвизора вместо текста кабинета случайные буквы: так обещает политика
	await expect(page.locator('.ym-hide-content').filter({ hasText: 'Здесь появятся ваши результаты' })).toHaveCount(1)
	// Вход на сервере не настроен: формы нет
	await expect(page.getByLabel('Почта')).toHaveCount(0)
	await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute('content', /noindex/)
	await expectNoHorizontalScroll(page)
	await page.screenshot({ path: shot(info, 'account-empty'), fullPage: true })
	expect(errors, errors.join('\n')).toEqual([])
})

test('кабинет: история без входа, удаление и возврат', async ({ page }, info) => {
	const errors = await prepare(page)
	await mockAccount(page, { login: false, signedIn: false })
	const now = Date.now()
	await withHistory(
		page,
		[
			{ quiz: 'stress-level', code: code(1), at: now },
			{ quiz: 'stress-level', code: code(3), at: now - 30 * DAY },
			{ quiz: 'net-takogo-testa', code: 'a111', at: now }
		],
		{ 'sq:progress:attachment-style': JSON.stringify({ v: 1, answers: [0, 1, ...Array(13).fill(null)], index: 2, startedAt: now }) }
	)
	await page.goto('/account')
	await expect(page.getByText('Отвечено 2 из 15')).toBeVisible()
	await expect(page.getByRole('link', { name: 'Продолжить' })).toHaveAttribute('href', '/tests/attachment-style')
	const card = page.getByTestId('history-card')
	await expect(card).toHaveCount(1)
	await expect(card).toContainText('Тест на уровень стресса')
	await expect(card).toContainText(/\d+ из \d+/)
	// Вебвизор скрывает здесь текст, но не атрибуты: названий и дат в них быть не должно
	const attributes = await card.evaluate(node => [...node.querySelectorAll('*')].flatMap(el => [...el.attributes].map(a => a.value)))
	expect(attributes.filter(value => /[а-яё]/i.test(value))).toEqual([])
	await expect(card).toContainText('Прошлый раз')
	await expect(page.getByRole('heading', { name: /Пройдено 1 из \d+/ })).toBeVisible()
	await expect(page.getByRole('link', { name: 'Личный кабинет, пройдено: 1 тест' })).toBeVisible()
	await expectNoBadText(page)
	await expectNoHorizontalScroll(page)

	await press(info, card.getByText('Все попытки: 2'))
	const remove = card.getByRole('button', { name: /Удалить результат/ })
	await expect(remove).toHaveCount(2)
	await page.screenshot({ path: shot(info, 'account-history'), fullPage: true })
	await press(info, remove.last())
	await expect(card.getByText('Все попытки')).toHaveCount(0)
	await press(info, page.getByRole('button', { name: 'Вернуть' }))
	await expect(card.getByText('Все попытки: 2')).toBeVisible()

	await page.reload()
	await expect(card.getByText('Все попытки: 2')).toBeVisible()
	await press(info, card.getByRole('link', { name: 'Открыть разбор' }))
	await expect(page.getByTestId('result-hero')).toBeVisible()
	await expect(page.getByTestId('result-saved')).toBeVisible()
	expect(errors, errors.join('\n')).toEqual([])
})

test('кабинет: результат до появления истории не теряется', async ({ page }) => {
	await prepare(page)
	await mockAccount(page, { login: false, signedIn: false })
	await withHistory(page, [], { 'sq:last:stress-level': code(2) })
	await page.goto('/account')
	await expect(page.getByTestId('history-card')).toContainText('Дата не записана')
	await page.goto('/tests/stress-level')
	await expect(page.getByRole('link', { name: 'Мой прошлый результат' })).toHaveAttribute('href', `/tests/stress-level/result/${code(2)}`)
})

test('чужая ссылка на результат не попадает в историю', async ({ page }) => {
	await prepare(page)
	await page.goto(`/tests/stress-level/result/${code(2)}`)
	await expect(page.getByTestId('result-hero')).toBeVisible()
	await expect(page.getByTestId('result-saved')).toHaveCount(0)
	await expect(page.getByRole('link', { name: 'Личный кабинет', exact: true }).first()).toBeVisible()
})

test('кабинет: вход по коду из письма и выход', async ({ page }, info) => {
	const errors = await prepare(page)
	await mockAccount(page, { login: true, signedIn: false })
	const local = { quiz: 'stress-level', code: code(1), at: Date.now() }
	const phone = { quiz: 'stress-level', code: code(3), at: Date.now() - 30 * DAY }
	await withHistory(page, [local])
	const sent: unknown[] = []
	await page.route('**/api/account/code', route => {
		sent.push(route.request().postDataJSON())
		return route.fulfill({ json: { ok: true } })
	})
	await page.route('**/api/account/login', route => {
		const body = route.request().postDataJSON()
		if (body.code !== '123456') return route.fulfill({ status: 400, json: { error: 'Код не подошёл' } })
		sent.push(body.items)
		return route.fulfill({
			json: { rows: [local, phone].map(e => ({ ...e, summary: { title: 'Итог', value: '1 из 2', percent: 50 } })) }
		})
	})
	await page.route('**/api/account/logout', route => route.fulfill({ json: { saved: true } }))
	await page.goto('/account')

	await page.getByLabel('Почта').fill('anna@mail.ru')
	await press(info, page.getByRole('button', { name: 'Получить код' }))
	// Без согласия письмо не уходит
	await expect(page.getByText('Отметьте согласие')).toBeVisible()
	expect(sent).toEqual([])
	await press(info, page.locator('label[for="account-agree"]').first())
	await page.screenshot({ path: shot(info, 'account-login'), fullPage: true })
	await press(info, page.getByRole('button', { name: 'Получить код' }))
	await expect(page.getByText('a•••@mail.ru')).toBeVisible()
	expect(sent).toEqual([{ email: 'anna@mail.ru', agree: true }])
	await expect(page.getByText(/Новый код через \d+ с/)).toBeVisible()

	await page.getByLabel('Код из письма').pressSequentially('000000')
	await expect(page.getByText('Код не подошёл')).toBeVisible()
	await page.getByLabel('Код из письма').fill('')
	await page.getByLabel('Код из письма').pressSequentially('123456')
	await expect(page.getByRole('heading', { name: 'Вы вошли' })).toBeVisible()
	expect(sent[1]).toEqual([local])
	await expect(page.getByText('Все попытки: 2')).toBeVisible()
	await expectNoHorizontalScroll(page)
	await page.screenshot({ path: shot(info, 'account-signed-in'), fullPage: true })

	await press(info, page.getByRole('button', { name: 'Выйти' }))
	await expect(page.getByText('История убрана из этого браузера')).toBeVisible()
	await expect(page.getByRole('heading', { name: 'Здесь появятся ваши результаты' })).toBeVisible()
	expect(await page.evaluate(() => localStorage.getItem('sq:account'))).toBeNull()
	expect(errors.filter(e => !e.includes('400'))).toEqual([])
})

test('кабинет: вышли, пока грузилась история', async ({ page }, info) => {
	await prepare(page)
	await mockAccount(page, { login: true, signedIn: true })
	const entry = { quiz: 'stress-level', code: code(1), at: Date.now() }
	await withHistory(page, [{ ...entry, synced: true }], { 'sq:account': 'a•••@mail.ru' })
	let answer = () => {}
	const signedOut = new Promise<void>(resolve => (answer = resolve))
	await page.route('**/api/account/results', async route => {
		await signedOut
		await route.fulfill({ json: { rows: [{ ...entry, summary: { title: 'Итог', value: '1 из 2', percent: 50 } }] } })
	})
	await page.route('**/api/account/logout', route => route.fulfill({ json: { saved: true } }))
	await page.goto('/account')
	await press(info, page.getByRole('button', { name: 'Выйти' }))
	const empty = page.getByRole('heading', { name: 'Здесь появятся ваши результаты' })
	await expect(empty).toBeVisible()

	const late = page.waitForResponse('**/api/account/results')
	answer()
	await (await late).finished()
	await page.waitForTimeout(300)
	// Опоздавший ответ не должен вернуть историю на устройство
	await expect(empty).toBeVisible()
	expect(await page.evaluate(() => [localStorage.getItem('sq:history'), localStorage.getItem('sq:account')])).toEqual(['[]', null])
})

test('кабинет: при выходе последний результат не записался', async ({ page }, info) => {
	await prepare(page)
	await mockAccount(page, { login: true, signedIn: true })
	const entry = { quiz: 'stress-level', code: code(1), at: Date.now() }
	await withHistory(page, [entry], { 'sq:account': 'a•••@mail.ru' })
	await page.route('**/api/account/results', route => route.fulfill({ status: 503, json: { error: 'Кабинет сейчас недоступен' } }))
	await page.route('**/api/history', route => route.fulfill({ json: { rows: [] } }))
	await page.route('**/api/account/logout', route => route.fulfill({ json: { saved: false } }))
	await page.goto('/account')
	await press(info, page.getByRole('button', { name: 'Выйти' }))
	await expect(page.getByText('последние результаты не попали в кабинет')).toBeVisible()
	await expect(page.getByText('История убрана из этого браузера')).toHaveCount(0)
	await expect(page.getByTestId('history-card')).toHaveCount(1)
})

test('кабинет: пока результат удаляется, второй раз не нажать', async ({ page }) => {
	await prepare(page)
	await mockAccount(page, { login: true, signedIn: true })
	const entry = { quiz: 'stress-level', code: code(1), at: Date.now() }
	await withHistory(page, [{ ...entry, synced: true }], { 'sq:account': 'a•••@mail.ru' })
	let removals = 0
	let answer = () => {}
	const allowed = new Promise<void>(resolve => (answer = resolve))
	await page.route('**/api/account/results', async route => {
		if (route.request().method() === 'POST') {
			return route.fulfill({ json: { rows: [{ ...entry, summary: { title: 'Итог', value: '1 из 2', percent: 50 } }] } })
		}
		removals++
		await allowed
		await route.fulfill({ json: { ok: true } })
	})
	await page.goto('/account')
	await expect(page.getByText('1 из 2')).toBeVisible()
	const remove = page.getByRole('button', { name: /Удалить результат: Тест на уровень стресса/ })
	await remove.press('Enter')
	await expect(remove).toBeDisabled()
	// С клавиатуры можно повторить, если удалить не вышло
	await expect(remove).toBeFocused()
	await remove.press('Enter')
	answer()
	await expect(page.getByText('Результат удалён')).toBeVisible()
	await expect(page.getByTestId('history-card')).toHaveCount(0)
	expect(removals).toBe(1)
})

test('кабинет: опоздавшие итоги не стирают те, что пришли со входом', async ({ page }, info) => {
	await prepare(page)
	await mockAccount(page, { login: true, signedIn: false })
	const local = { quiz: 'stress-level', code: code(1), at: Date.now() }
	const phone = { quiz: 'temperament', code: code(1), at: Date.now() - DAY }
	await withHistory(page, [local])
	let answer = () => {}
	const signedIn = new Promise<void>(resolve => (answer = resolve))
	await page.route('**/api/history', async route => {
		await signedIn
		await route.fulfill({ json: { rows: [{ ...local, summary: { title: 'Старый ответ', value: null, percent: null } }] } })
	})
	await page.route('**/api/account/login', route =>
		route.fulfill({ json: { rows: [local, phone].map(e => ({ ...e, summary: { title: `Итог: ${e.quiz}`, value: null, percent: null } })) } })
	)
	await page.goto('/account')
	await page.getByLabel('Почта').fill('anna@mail.ru')
	await press(info, page.locator('label[for="account-agree"]').first())
	await press(info, page.getByRole('button', { name: 'Код уже есть' }))
	await page.getByLabel('Код из письма').pressSequentially('123456')
	await expect(page.getByText('Итог: temperament')).toBeVisible()
	answer()
	await expect(page.getByText('Старый ответ')).toBeVisible()
	await expect(page.getByText('Итог: temperament')).toBeVisible()
})

test('кабинет: код уже пришёл, а страница перезагрузилась', async ({ page }, info) => {
	await prepare(page)
	await mockAccount(page, { login: true, signedIn: false })
	let letters = 0
	await page.route('**/api/account/code', route => {
		letters++
		return route.fulfill({ json: { ok: true } })
	})
	await page.route('**/api/account/login', route => route.fulfill({ json: { rows: [] } }))
	await page.goto('/account')
	const have = page.getByRole('button', { name: 'Код уже есть' })
	await page.getByLabel('Почта').fill('anna@mail.ru')
	await press(info, have)
	await expect(page.getByText('Отметьте согласие')).toBeVisible()
	await press(info, page.locator('label[for="account-agree"]').first())
	await press(info, have)
	await page.getByLabel('Код из письма').pressSequentially('123456')
	await expect(page.getByRole('heading', { name: 'Вы вошли' })).toBeVisible()
	expect(letters, 'новое письмо не запрашивали').toBe(0)
})

test('кабинет: сеанс кончился на другом устройстве', async ({ page }) => {
	await prepare(page)
	await mockAccount(page, { login: true, signedIn: false })
	const now = Date.now()
	await withHistory(
		page,
		[
			{ quiz: 'stress-level', code: code(1), at: now },
			{ quiz: 'stress-level', code: code(3), at: now - DAY, synced: true }
		],
		{ 'sq:account': 'a•••@mail.ru' }
	)
	await page.goto('/account')
	await expect(page.getByLabel('Почта')).toBeVisible()
	// Копия кабинета стёрта, остался только результат, которого в кабинете не было
	const stored = await page.evaluate(() => [localStorage.getItem('sq:history'), localStorage.getItem('sq:account')])
	expect(stored).toEqual([JSON.stringify([{ quiz: 'stress-level', code: code(1), at: now }]), null])
})
