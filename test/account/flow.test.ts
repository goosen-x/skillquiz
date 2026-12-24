import { NextRequest } from 'next/server'
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { getQuiz } from '@/lib/quiz/catalog'

/**
 * Вход и история целиком, через те же обработчики, что и на сайте.
 * Нужна пустая база: TEST_DATABASE_URL. В CI её поднимает шаг «Юнит-тесты»,
 * на Mac mini это локальный Postgres из CLAUDE.md.
 */
const url = process.env.TEST_DATABASE_URL

const mail = vi.hoisted(() => ({
	sent: [] as { to: string; code: string }[],
	broken: false,
	/** Что происходит, пока письмо ещё уходит */
	during: null as null | ((code: string) => Promise<void>)
}))
vi.mock('@/lib/account/mail', () => ({
	sendCode: async (to: string, code: string) => {
		await mail.during?.(code)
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
		mail.during = null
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

	it('повторная отправка не удваивает историю: и без даты, и когда часы спешат', async () => {
		const items = [
			{ quiz: 'stress-level', code: stress, at: Date.now() + 5000 },
			{ quiz: 'stress-level', code: calm, at: null }
		]
		const { token } = await login('repeat@example.com', items)
		expect(await history(token, items)).toHaveLength(2)
	})

	it('дата из будущего и из прошлого века не записывается', async () => {
		const { rows } = await login('dates@example.com', [
			{ quiz: 'stress-level', code: stress, at: Date.now() + 365 * day },
			{ quiz: 'stress-level', code: calm, at: 5 }
		])
		expect(rows.map((r: { at: number | null }) => r.at)).toEqual([null, null])
	})

	it('вопросы в тесте изменились: старая попытка остаётся без итога, мусор отброшен', async () => {
		const { rows } = await login('old@example.com', [
			{ quiz: 'stress-level', code: 'a111', at },
			{ quiz: 'stress-level', code: '<b>', at },
			{ quiz: 'net-takogo-testa', code: 'a111', at }
		])
		expect(rows).toEqual([{ quiz: 'stress-level', code: 'a111', at, summary: null }])
	})

	it('в кабинете остаются 300 последних прохождений', async () => {
		const many = Array.from({ length: 300 }, (_, i) => ({ quiz: 'stress-level', code: stress, at: at - i * 1000 }))
		const { token } = await login('many@example.com', many)
		const rows = await history(token, [{ quiz: 'stress-level', code: calm, at: at + 1000 }])
		expect(rows).toHaveLength(300)
		expect(rows[0].code).toBe(calm)
		expect(rows[299].at).toBe(many[298].at)
	})

	it('код: пять попыток, один раз, десять минут', async () => {
		const email = 'code@example.com'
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

	it('код подходит, только когда письмо ушло', async () => {
		const email = 'slow@example.com'
		const enter = async (code: string) => (await loginRoute.POST(request('POST', { email, code, items: [] }))).status
		const early: number[] = []
		let code = ''
		mail.during = async value => {
			code = value
			early.push(await enter(value))
		}
		expect((await askCode(email)).status).toBe(200)
		expect(early).toEqual([400])
		expect(await enter(code)).toBe(200)

		const log = vi.spyOn(console, 'error').mockImplementation(() => undefined)
		mail.broken = true
		expect((await askCode(email)).status).toBe(502)
		expect(await enter(code), 'код из неушедшего письма').toBe(400)
		log.mockRestore()
	})

	it('пустые запросы не закрывают вход остальным, метка в адресе не даёт новых писем', async () => {
		for (let i = 0; i < 260; i++) expect((await codeRoute.POST(request('POST', {}))).status).toBe(400)
		for (let i = 0; i < 10; i++) expect((await askCode(`fl.ood+${i}@example.com`)).status).toBe(200)
		expect((await askCode('flood@example.com')).status, 'одиннадцатое письмо в тот же ящик за сутки').toBe(429)
		expect((await askCode('neighbour@example.com')).status, 'другой ящик не страдает').toBe(200)

		for (let i = 0; i < 5; i++) {
			expect((await askCode(`one+${i}@ya.ru`)).status).toBe(200)
			expect((await askCode(`one+${i}@yandex.kz`)).status).toBe(200)
		}
		expect((await askCode('one@yandex.ru')).status, 'у Яндекса это один ящик').toBe(429)
	})

	it('один компьютер не может занять все письма за сутки', async () => {
		const ask = async () => {
			const from = request('POST', {})
			from.headers.set('x-real-ip', '10.9.9.9')
			return (await codeRoute.POST(from)).status
		}
		const passed: number[] = []
		const clock = vi.spyOn(Date, 'now')
		const start = Date.now()
		for (let hour = 0; hour < 4; hour++) {
			clock.mockReturnValue(start + hour * 61 * 60_000)
			const statuses: number[] = []
			for (let i = 0; i < 40; i++) statuses.push(await ask())
			passed.push(statuses.filter(s => s === 400).length)
		}
		clock.mockRestore()
		expect(passed, 'по часам').toEqual([20, 0, 0, 0])
	})

	it('со всего сайта уходит не больше 250 писем в сутки, и об этом есть строка в логе', async () => {
		// Свой счётчик: иначе занятый предел достанется следующим проверкам
		vi.resetModules()
		const { POST } = await import('@/app/api/account/code/route')
		const log = vi.spyOn(console, 'error').mockImplementation(() => undefined)
		const passed: number[] = []
		const clock = vi.spyOn(Date, 'now')
		const start = Date.now()
		for (const hour of [0, 23, 25]) {
			clock.mockReturnValue(start + hour * 60 * 60_000)
			const answers = await Promise.all(
				Array.from({ length: 251 }, (_, i) => POST(request('POST', { email: `all${hour}x${i}@example.com`, agree: true })))
			)
			passed.push(answers.filter(a => a.status === 200).length)
		}
		clock.mockRestore()
		await (await (await import('@/lib/db')).getDb()).end()
		const lines = log.mock.calls.map(call => call.join(' '))
		log.mockRestore()
		expect(passed, 'сразу, через 23 часа и через 25').toEqual([250, 0, 250])
		expect(lines).toHaveLength(1 + 251 + 1)
		expect(lines[0]).toBe('account: письма на сегодня кончились, код никому не уходит')
	})

	it('сбой базы и почты не съедает письма, которые человек так и не получил', async () => {
		const log = vi.spyOn(console, 'error').mockImplementation(() => undefined)
		const down = vi.spyOn(await getDb(), 'query').mockRejectedValue(new Error('база лежит') as never)
		for (let i = 0; i < 12; i++) expect((await askCode('patient@example.com')).status).toBe(503)
		down.mockRestore()
		mail.broken = true
		for (let i = 0; i < 12; i++) expect((await askCode('patient@example.com')).status).toBe(502)
		mail.broken = false
		log.mockRestore()
		expect((await askCode('patient@example.com')).status).toBe(200)
	})

	it('первое письмо зависло и отказало: код из второго продолжает подходить', async () => {
		const email = 'stuck@example.com'
		const log = vi.spyOn(console, 'error').mockImplementation(() => undefined)
		let release = () => {}
		let started = () => {}
		const waiting = new Promise<void>(resolve => (started = resolve))
		mail.during = () => {
			started()
			return new Promise((_, reject) => (release = () => reject(new Error('почта молчала'))))
		}
		const first = askCode(email)
		await waiting
		mail.during = null
		await (await getDb()).query(`UPDATE account_codes SET sent_at = now() - interval '1 minute'`)
		expect((await askCode(email)).status).toBe(200)
		release()
		expect((await first).status).toBe(502)
		log.mockRestore()
		const enter = await loginRoute.POST(request('POST', { email, code: mail.sent.at(-1)!.code, items: [] }))
		expect(enter.status).toBe(200)
	})

	it('опоздавшее первое письмо не включает код второго, которое ещё не ушло', async () => {
		const email = 'late@example.com'
		const letters: { code: string; send: () => void }[] = []
		mail.during = code => new Promise(resolve => letters.push({ code, send: resolve }))
		const enter = async () => (await loginRoute.POST(request('POST', { email, code: letters[1].code, items: [] }))).status
		const first = askCode(email)
		await vi.waitFor(() => expect(letters).toHaveLength(1))
		await (await getDb()).query(`UPDATE account_codes SET sent_at = now() - interval '1 minute'`)
		const second = askCode(email)
		await vi.waitFor(() => expect(letters).toHaveLength(2))
		letters[0].send()
		expect((await first).status).toBe(200)
		expect(await enter()).toBe(400)
		letters[1].send()
		expect((await second).status).toBe(200)
		expect(await enter()).toBe(200)
	})

	it('письма: не чаще раза в минуту и не больше пяти в час на адрес', async () => {
		const db = await getDb()
		expect((await askCode('a@example.com')).status).toBe(200)
		expect((await askCode('a@example.com')).status).toBe(429)
		// Отказ не тратит суточный запас писем
		for (let i = 0; i < 20; i++) expect((await askCode('a@example.com')).status).toBe(429)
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

	it('чужой сайт не может войти за человека и ничего не меняет', async () => {
		const { token } = await login('mine@example.com', [{ quiz: 'stress-level', code: stress, at }])
		await askCode('evil@example.com')
		const code = mail.sent.at(-1)!.code
		const from = (origin: string, method: string, body: unknown) =>
			new NextRequest('https://skillquiz.ru/api/account', {
				method,
				headers: {
					origin,
					host: 'skillquiz.ru',
					'content-type': 'text/plain',
					'x-real-ip': `10.0.0.${++ip}`,
					cookie: `sq_session=${token}`
				},
				body: JSON.stringify(body)
			})
		const entry = { email: 'evil@example.com', code, items: [] }
		for (const origin of ['https://evil.example', 'https://preview.skillquiz.ru', 'https://skillquiz.ru.evil.example', 'null']) {
			const answers = [
				await loginRoute.POST(from(origin, 'POST', entry)),
				await logoutRoute.POST(from(origin, 'POST', {})),
				await codeRoute.POST(from(origin, 'POST', { email: 'victim@example.com', agree: true })),
				await resultsRoute.POST(from(origin, 'POST', { items: [] })),
				await resultsRoute.DELETE(from(origin, 'DELETE', { quiz: 'stress-level', code: stress, at })),
				await account.DELETE(from(origin, 'DELETE', {}))
			]
			expect(answers.map(a => a.status), origin).toEqual(Array(6).fill(403))
			expect(answers.every(a => a.headers.get('set-cookie') === null), origin).toBe(true)
		}
		expect(mail.sent.at(-1)!.to).toBe('evil@example.com')
		expect(await history(token)).toHaveLength(1)
		expect((await loginRoute.POST(from('https://skillquiz.ru', 'POST', entry))).status, 'со своего сайта').toBe(200)
	})

	it('удаление одного прохождения и всего кабинета', async () => {
		const items = [
			{ quiz: 'stress-level', code: stress, at },
			{ quiz: 'stress-level', code: stress, at: null }
		]
		const { token } = await login('remove@example.com', items)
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
		const first = await login('exit@example.com')
		const second = await login('exit@example.com')
		await logoutRoute.POST(request('POST', undefined, first.token))
		const signedIn = async (token: string) => (await (await account.GET(request('GET', undefined, token))).json()).signedIn
		expect(await signedIn(first.token)).toBe(false)
		expect(await signedIn(second.token)).toBe(true)
	})

	it('выход забирает в кабинет неотправленное и убирает cookie, даже если база лежит', async () => {
		const first = await login('leave@example.com')
		const second = await login('leave@example.com')
		const out = await logoutRoute.POST(request('POST', { items: [{ quiz: 'stress-level', code: stress, at }] }, first.token))
		expect(await out.json()).toEqual({ saved: true })
		expect(out.headers.get('set-cookie')).toMatch(/Max-Age=0/)
		expect(await history(second.token)).toHaveLength(1)

		// Список не разобрать: сказать «сохранено» нельзя, иначе браузер сотрёт результаты, которых в кабинете нет
		const third = await login('leave@example.com')
		const entry = { quiz: 'stress-level', code: calm, at }
		const broken = await logoutRoute.POST(request('POST', { items: [entry, { ...entry, at: 1.5 }] }, third.token))
		expect(await broken.json()).toEqual({ saved: false })
		expect(broken.headers.get('set-cookie')).toMatch(/Max-Age=0/)

		const log = vi.spyOn(console, 'error').mockImplementation(() => undefined)
		const down = vi.spyOn(await getDb(), 'query').mockRejectedValue(new Error('база лежит') as never)
		const late = await logoutRoute.POST(request('POST', { items: [] }, second.token))
		down.mockRestore()
		log.mockRestore()
		expect(late.status).toBe(200)
		expect(await late.json(), 'результаты остаются на устройстве').toEqual({ saved: false })
		expect(late.headers.get('set-cookie')).toMatch(/Max-Age=0/)
	})

	it('вход выключили: вошедший видит историю и может её удалить', async () => {
		const { token } = await login('off@example.com', [{ quiz: 'stress-level', code: stress, at }])
		const from = process.env.SMTP_FROM
		delete process.env.SMTP_FROM
		expect(await (await account.GET(request('GET', undefined, token))).json()).toEqual({ login: false, signedIn: true })
		expect(await history(token)).toHaveLength(1)
		expect((await account.DELETE(request('DELETE', undefined, token))).status).toBe(200)
		process.env.SMTP_FROM = from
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
