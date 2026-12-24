import { NextRequest } from 'next/server'
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { getQuiz } from '@/lib/quiz/catalog'

/**
 * Вход и история целиком, через те же обработчики, что и на сайте.
 * Нужна пустая база: TEST_DATABASE_URL. В CI её поднимает шаг «Юнит-тесты»,
 * на Mac mini это локальный Postgres из CLAUDE.md.
 */
const url = process.env.TEST_DATABASE_URL

const mail = vi.hoisted(() => ({ sent: [] as { to: string; code: string }[], broken: false }))
vi.mock('@/lib/account/mail', () => ({
	sendCode: async (to: string, code: string) => {
		if (mail.broken) throw Object.assign(new Error(`550 ${to} not found`), { responseCode: 550 })
		mail.sent.push({ to, code })
	}
}))

describe.skipIf(!url)('личный кабинет', async () => {
	Object.assign(process.env, {
		DATABASE_URL: url,
		SMTP_HOST: 'localhost',
		SMTP_FROM: 'SkillQuiz <test@example.com>',
		ACCOUNT_SECRET: 'секрет-только-для-тестов-0123456789'
	})
	const { getDb } = await import('@/lib/db')
	const account = await import('@/app/api/account/route')
	const codeRoute = await import('@/app/api/account/code/route')
	const loginRoute = await import('@/app/api/account/login/route')
	const logoutRoute = await import('@/app/api/account/logout/route')
	const resultsRoute = await import('@/app/api/account/results/route')

	let ip = 0
	/** Каждый запрос с нового адреса, чтобы ограничение частоты не мешало остальным проверкам */
	const request = (method: string, body?: unknown, token?: string) =>
		new NextRequest('https://skillquiz.ru/api/account', {
			method,
			headers: { 'x-real-ip': `10.0.0.${++ip}`, ...(token && { cookie: `sq_session=${token}` }) },
			...(body !== undefined && { body: JSON.stringify(body) })
		})

	const askCode = (email: string) => codeRoute.POST(request('POST', { email, agree: true }))
	const login = async (email: string, items: unknown[] = []) => {
		expect((await askCode(email)).status).toBe(200)
		const res = await loginRoute.POST(request('POST', { email, code: mail.sent.at(-1)!.code, items }))
		expect(res.status).toBe(200)
		return { rows: (await res.json()).rows, token: res.cookies.get('sq_session')!.value, cookie: res.headers.get('set-cookie')! }
	}
	const history = async (token: string, items: unknown[] = []) =>
		(await (await resultsRoute.POST(request('POST', { items }, token))).json()).rows

	const stress = `a${'2'.repeat(getQuiz('stress-level')!.questions.length)}`
	const calm = `a${'0'.repeat(getQuiz('stress-level')!.questions.length)}`
	const day = 24 * 3600 * 1000
	const at = Date.now() - 3 * day

	beforeEach(async () => {
		mail.sent.length = 0
		mail.broken = false
		await (await getDb()).query('TRUNCATE accounts, account_codes, account_sessions, account_results CASCADE')
	})
	afterAll(async () => (await getDb()).end())

	it('история браузера переезжает в кабинет и видна с другого устройства', async () => {
		const phone = await login('Anna@Example.com', [
			{ quiz: 'stress-level', code: stress, at },
			{ quiz: 'temperament', code: 'a', at }
		])
		// Код от другого теста отброшен, верный сохранён с датой и итогом
		expect(phone.rows).toHaveLength(1)
		expect(phone.rows[0]).toMatchObject({ quiz: 'stress-level', code: stress, at, summary: { percent: expect.any(Number) } })
		expect(phone.cookie).toMatch(/HttpOnly/i)
		expect(phone.cookie).toMatch(/SameSite=lax/i)

		await (await getDb()).query(`UPDATE account_codes SET sent_at = now() - interval '1 hour'`)
		// Тот же ящик, записанный иначе, открывает тот же кабинет
		const laptop = await login(' anna@example.com ', [{ quiz: 'stress-level', code: calm, at: at + day }])
		expect(laptop.rows.map((r: { code: string }) => r.code)).toEqual([calm, stress])
		expect(await history(phone.token)).toEqual(laptop.rows)
	})

	it('повторная отправка не удваивает историю, даже без даты', async () => {
		const items = [
			{ quiz: 'stress-level', code: stress, at },
			{ quiz: 'stress-level', code: calm, at: null }
		]
		const { token } = await login('a@example.com', items)
		expect(await history(token, items)).toHaveLength(2)
	})

	it('дата из будущего и из прошлого века исправляется', async () => {
		const { rows } = await login('a@example.com', [
			{ quiz: 'stress-level', code: stress, at: Date.now() + 365 * day },
			{ quiz: 'stress-level', code: calm, at: 5 }
		])
		expect(rows[0].at).toBeLessThanOrEqual(Date.now())
		expect(rows[1].at).toBeNull()
	})

	it('код: пять попыток, один раз, десять минут', async () => {
		const email = 'a@example.com'
		await askCode(email)
		const { code } = mail.sent[0]
		const wrong = code === '000000' ? '111111' : '000000'
		const attempt = (value: string) => loginRoute.POST(request('POST', { email, code: value, items: [] }))
		for (let i = 0; i < 5; i++) expect((await attempt(wrong)).status).toBe(400)
		expect((await attempt(code)).status, 'после пяти ошибок не подходит и верный').toBe(400)

		await (await getDb()).query(`UPDATE account_codes SET sent_at = now() - interval '1 hour'`)
		await askCode(email)
		const next = mail.sent[1].code
		expect((await attempt(next)).status).toBe(200)
		expect((await attempt(next)).status, 'второй раз тот же код не подходит').toBe(400)

		await askCode(email)
		await (await getDb()).query(`UPDATE account_codes SET expires_at = now() - interval '1 second'`)
		expect((await attempt(mail.sent[2].code)).status, 'просроченный').toBe(400)
	})

	it('письма: не чаще раза в минуту и не больше пяти в час на адрес', async () => {
		const db = await getDb()
		expect((await askCode('a@example.com')).status).toBe(200)
		expect((await askCode('a@example.com')).status).toBe(429)
		expect((await askCode('b@example.com')).status, 'другой адрес не страдает').toBe(200)
		for (let i = 0; i < 4; i++) {
			await db.query(`UPDATE account_codes SET sent_at = now() - interval '2 minutes'`)
			expect((await askCode('a@example.com')).status).toBe(200)
		}
		await db.query(`UPDATE account_codes SET sent_at = now() - interval '2 minutes'`)
		expect((await askCode('a@example.com')).status, 'шестое письмо за час').toBe(429)
		await db.query(`UPDATE account_codes SET window_at = now() - interval '61 minutes'`)
		expect((await askCode('a@example.com')).status, 'через час снова можно').toBe(200)
	})

	it('письмо не ушло: в логе нет адреса, новый код можно просить сразу', async () => {
		const log = vi.spyOn(console, 'error').mockImplementation(() => undefined)
		mail.broken = true
		expect((await askCode('anna@example.com')).status).toBe(502)
		expect(JSON.stringify(log.mock.calls)).not.toContain('anna')
		log.mockRestore()
		mail.broken = false
		expect((await askCode('anna@example.com')).status).toBe(200)
	})

	it('без согласия и с кривым адресом письмо не уходит', async () => {
		expect((await codeRoute.POST(request('POST', { email: 'a@example.com' }))).status).toBe(400)
		expect((await codeRoute.POST(request('POST', { email: 'не почта', agree: true }))).status).toBe(400)
		expect(mail.sent).toEqual([])
	})

	it('чужую историю не прочитать и не удалить', async () => {
		const item = { quiz: 'stress-level', code: stress, at }
		const anna = await login('anna@example.com', [item])
		const boris = await login('boris@example.com')
		expect(await history(boris.token)).toEqual([])
		await resultsRoute.DELETE(request('DELETE', item, boris.token))
		expect(await history(anna.token)).toHaveLength(1)
		for (const token of [undefined, 'poddelka', '']) {
			expect((await resultsRoute.POST(request('POST', { items: [] }, token))).status).toBe(401)
			expect((await account.DELETE(request('DELETE', undefined, token))).status).toBe(401)
		}
	})

	it('удаление одного прохождения и всего кабинета', async () => {
		const items = [
			{ quiz: 'stress-level', code: stress, at },
			{ quiz: 'stress-level', code: stress, at: null }
		]
		const { token } = await login('a@example.com', items)
		await resultsRoute.DELETE(request('DELETE', items[1], token))
		expect(await history(token)).toMatchObject([{ at }])

		expect((await account.DELETE(request('DELETE', undefined, token))).status).toBe(200)
		const db = await getDb()
		for (const table of ['accounts', 'account_sessions', 'account_results']) {
			expect((await db.query(`SELECT 1 FROM ${table}`)).rowCount, table).toBe(0)
		}
		expect(await (await account.GET(request('GET', undefined, token))).json()).toEqual({ login: true, signedIn: false })
	})

	it('выход закрывает только этот сеанс', async () => {
		const first = await login('a@example.com')
		const second = await login('a@example.com')
		await logoutRoute.POST(request('POST', undefined, first.token))
		const signedIn = async (token: string) => (await (await account.GET(request('GET', undefined, token))).json()).signedIn
		expect(await signedIn(first.token)).toBe(false)
		expect(await signedIn(second.token)).toBe(true)
	})

	it('в базе нет ни почты, ни кода, ни токена', async () => {
		const { token } = await login('anna.secret@example.com', [{ quiz: 'stress-level', code: stress, at }])
		await askCode('anna.secret@example.com')
		const db = await getDb()
		const dump = JSON.stringify(
			await Promise.all(['accounts', 'account_codes', 'account_sessions', 'account_results'].map(t => db.query(`SELECT * FROM ${t}`).then(r => r.rows)))
		)
		for (const secret of ['anna', 'example.com', mail.sent.at(-1)!.code, token]) expect(dump).not.toContain(secret)
	})

	it('без ключа и почты вход выключен, а не сломан', async () => {
		const secret = process.env.ACCOUNT_SECRET
		delete process.env.ACCOUNT_SECRET
		expect(await (await account.GET(request('GET'))).json()).toEqual({ login: false, signedIn: false })
		expect((await askCode('a@example.com')).status).toBe(503)
		process.env.ACCOUNT_SECRET = secret
	})
})
