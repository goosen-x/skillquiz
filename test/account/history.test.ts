import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { LocalEntry } from '@/lib/account/history'

/** История в браузере: что остаётся на устройстве после выхода, конца сеанса и опоздавших ответов */

class MemoryStorage {
	[key: string]: unknown
	getItem(key: string) {
		return Object.hasOwn(this, key) ? this[key] : null
	}
	setItem(key: string, value: string) {
		this[key] = value
	}
	removeItem(key: string) {
		delete this[key]
	}
}

const mine: LocalEntry = { quiz: 'stress-level', code: 'a1', at: 1 }
const copy: LocalEntry = { quiz: 'stress-level', code: 'a2', at: 2, synced: true }
const row = ({ quiz, code, at }: LocalEntry) => ({ quiz, code, at, summary: null })

type Answer = { status?: number; body: unknown }
let requests: { method: string; path: string; body: unknown }[]
let respond: (request: { method: string; path: string }) => Answer | Promise<Answer>

/** Открывает сайт на устройстве, где в браузере уже лежит эта история */
async function open(entries: LocalEntry[], account: string | null) {
	const storage = new MemoryStorage()
	storage.setItem('sq:history', JSON.stringify(entries))
	if (account !== null) storage.setItem('sq:account', account)
	vi.stubGlobal('localStorage', storage)
	const listeners: ((event: { key: string }) => void)[] = []
	vi.stubGlobal('window', { addEventListener: (_: string, listener: (event: { key: string }) => void) => listeners.push(listener) })
	vi.resetModules()
	const history = await import('@/lib/account/history')
	const left = () => ({ entries: JSON.parse(String(storage.getItem('sq:history'))), account: storage.getItem('sq:account') })
	/** Значение поменяла соседняя вкладка */
	const otherTab = (key: string, value: string | null) => {
		if (value === null) storage.removeItem(key)
		else storage.setItem(key, value)
		listeners.forEach(listener => listener({ key }))
	}
	return { ...history, left, otherTab }
}

beforeEach(() => {
	requests = []
	vi.stubGlobal('fetch', async (path: string, init: { method: string; body?: string }) => {
		const request = { method: init.method, path, body: init.body && JSON.parse(init.body) }
		requests.push(request)
		const { status = 200, body } = await respond(request)
		return new Response(JSON.stringify(body), { status })
	})
})

describe('история в браузере', () => {
	it('сеанс кончился: копия кабинета стёрта, неотправленное осталось', async () => {
		const device = await open([mine, copy], 'a•••@mail.ru')
		respond = () => ({ body: { login: true, signedIn: false } })
		await device.checkLogin()
		expect(device.left()).toEqual({ entries: [mine], account: null })
	})

	it('кабинет ответил 401: то же самое', async () => {
		const device = await open([mine, copy], 'a•••@mail.ru')
		respond = () => ({ status: 401, body: { error: 'Войдите в кабинет ещё раз' } })
		await expect(device.loadRows()).rejects.toThrow('Войдите')
		expect(device.left()).toEqual({ entries: [mine], account: null })
	})

	it('база недоступна: историю не трогаем', async () => {
		const device = await open([mine, copy], 'a•••@mail.ru')
		respond = () => ({ status: 503, body: { error: 'Кабинет сейчас недоступен' } })
		await expect(device.checkLogin()).rejects.toThrow()
		await expect(device.loadRows()).rejects.toThrow()
		expect(device.left()).toEqual({ entries: [mine, copy], account: 'a•••@mail.ru' })
	})

	it('выход отправляет последнее в кабинет и ничего не оставляет', async () => {
		const device = await open([mine, copy], 'a•••@mail.ru')
		respond = () => ({ body: { saved: true } })
		expect(await device.signOut()).toBe(true)
		expect(requests).toEqual([{ method: 'POST', path: '/api/account/logout', body: { items: [mine] } }])
		expect(device.left()).toEqual({ entries: [], account: null })
	})

	it('при выходе база лежала: неотправленное остаётся, чтобы не пропало', async () => {
		const device = await open([mine, copy], 'a•••@mail.ru')
		respond = () => ({ body: { saved: false } })
		expect(await device.signOut(), 'человеку скажут, что в кабинет попало не всё').toBe(false)
		expect(device.left()).toEqual({ entries: [mine], account: null })
	})

	/** Кабинет отвечает на загрузку истории, только когда скажем. Остальное сразу */
	function slowCabinet() {
		const answers: ((rows: LocalEntry[]) => void)[] = []
		respond = ({ path, method }) =>
			path === '/api/account/results' && method === 'POST'
				? new Promise<Answer>(resolve => answers.push(entries => resolve({ body: { rows: entries.map(row) } })))
				: { body: { ok: true, saved: true, rows: [] } }
		return answers
	}
	const settle = () => new Promise(resolve => setTimeout(resolve, 5))

	it('удаление ждёт начатую отправку, и запись не возвращается', async () => {
		const device = await open([mine, copy], 'a•••@mail.ru')
		const answers = slowCabinet()
		const loading = device.loadRows()
		const removing = device.removeResult(mine)
		await settle()
		expect(requests.map(r => r.method)).toEqual(['POST'])
		answers[0]([copy, mine])
		await Promise.all([loading, removing])
		expect(requests.map(r => r.method)).toEqual(['POST', 'DELETE'])
		expect(device.left().entries).toEqual([copy])
	})

	it('отправки идут по очереди: ответ на раннюю не стирает новый результат', async () => {
		const device = await open([copy], 'a•••@mail.ru')
		const answers = slowCabinet()
		const loading = device.loadRows()
		await settle()
		device.addResult('stress-level', 'a3')
		await settle()
		expect(requests).toHaveLength(1)
		answers[0]([copy])
		await loading
		await settle()
		const fresh = device.left().entries[0]
		expect(fresh.code).toBe('a3')
		expect(requests[1].body).toMatchObject({ items: [{ code: 'a3' }] })
		answers[1]([fresh, copy])
		await settle()
		expect(device.left().entries.map((e: LocalEntry) => [e.code, e.synced])).toEqual([
			['a3', true],
			['a2', true]
		])
	})

	it('выход не ждёт загрузку, и её ответ ничего не возвращает', async () => {
		const device = await open([mine, copy], 'a•••@mail.ru')
		const answers = slowCabinet()
		const loading = device.loadRows()
		await device.signOut()
		expect(device.left()).toEqual({ entries: [], account: null })
		answers[0]([copy, mine])
		expect(await loading).toEqual([])
		expect(device.left()).toEqual({ entries: [], account: null })
	})

	it('следом вошёл другой человек с похожей почтой: чужая история ему не достаётся', async () => {
		const device = await open([copy], 'a•••@mail.ru')
		const answers = slowCabinet()
		const loading = device.loadRows()
		await device.signOut()
		await device.signIn('alex@mail.ru', '123456')
		answers[0]([copy])
		expect(await loading).toEqual([])
		expect(device.left()).toEqual({ entries: [], account: 'a•••@mail.ru' })
	})

	it('в соседней вкладке вышли и вошли с похожей почтой: прежняя история не возвращается', async () => {
		const device = await open([copy], 'a•••@mail.ru')
		const answers = slowCabinet()
		const loading = device.loadRows()
		await settle()
		device.otherTab('sq:history', '[]')
		device.otherTab('sq:account', null)
		device.otherTab('sq:account', 'a•••@mail.ru')
		answers[0]([copy])
		expect(await loading).toEqual([])
		expect(device.left()).toEqual({ entries: [], account: 'a•••@mail.ru' })
	})

	it('удалили и сразу вышли: человек узнаёт, что в кабинете запись осталась', async () => {
		const device = await open([copy], 'a•••@mail.ru')
		const answers = slowCabinet()
		const loading = device.loadRows()
		const refused = expect(device.removeResult(copy)).rejects.toThrow('Кабинет закрылся раньше')
		await settle()
		await device.signOut()
		answers[0]([copy])
		await Promise.all([loading, refused])
		expect(requests.map(r => r.path)).toEqual(['/api/account/results', '/api/account/logout'])
	})

	it('опоздавшая проверка входа не отменяет того, что человек уже сделал', async () => {
		const device = await open([copy], 'a•••@mail.ru')
		let answer = (_: { login: boolean; signedIn: boolean }) => {}
		respond = ({ method }) =>
			method === 'GET'
				? new Promise<Answer>(resolve => (answer = body => resolve({ body })))
				: { body: { saved: true, rows: [] } }
		const beforeExit = device.checkLogin()
		await settle()
		await device.signOut()
		answer({ login: true, signedIn: true })
		await beforeExit
		expect(device.left(), 'вышел и остался вышедшим').toEqual({ entries: [], account: null })

		const beforeEntry = device.checkLogin()
		await settle()
		await device.signIn('anna@mail.ru', '123456')
		answer({ login: true, signedIn: false })
		await beforeEntry
		expect(device.left().account, 'вошёл и остался вошедшим').toBe('a•••@mail.ru')
	})

	it('отказ на запрос из прошлого сеанса не закрывает новый', async () => {
		const device = await open([copy], 'a•••@mail.ru')
		let refuse = () => {}
		respond = ({ path }) =>
			path === '/api/account/results'
				? new Promise<Answer>(resolve => (refuse = () => resolve({ status: 401, body: { error: 'Войдите в кабинет ещё раз' } })))
				: { body: { saved: true, rows: [row(mine)] } }
		const loading = device.loadRows()
		await settle()
		await device.signOut()
		await device.signIn('boris@mail.ru', '123456')
		refuse()
		await expect(loading).rejects.toThrow('Войдите')
		expect(device.left()).toEqual({ entries: [{ ...mine, synced: true }], account: 'b•••@mail.ru' })
	})

	it('больше 300 записей не бывает, двойное «Вернуть» не создаёт копию', async () => {
		const many = Array.from({ length: 305 }, (_, i) => ({ quiz: 'stress-level', code: 'a1', at: 1000 - i }))
		const device = await open(many, null)
		respond = () => ({ body: { rows: [] } })
		await device.loadRows()
		expect((requests[0].body as { items: unknown[] }).items).toHaveLength(300)
		await device.removeResult(many[0])
		device.addResult('stress-level', 'a2')
		device.restoreResult(many[0])
		device.restoreResult(many[0])
		const { entries } = device.left()
		expect(entries).toHaveLength(300)
		expect(entries.filter((e: LocalEntry) => e.at === many[0].at)).toHaveLength(1)
	})

	it('«Вернуть» после удаления возвращает запись и в кабинет', async () => {
		const device = await open([copy], 'a•••@mail.ru')
		respond = ({ method }) => ({ body: method === 'DELETE' ? { ok: true } : { rows: [row(copy)] } })
		await device.removeResult(copy)
		expect(device.left().entries).toEqual([])
		device.restoreResult(copy)
		await vi.waitFor(() => expect(device.left().entries).toEqual([copy]))
		expect(requests.at(-1)).toMatchObject({ path: '/api/account/results', body: { items: [{ code: 'a2' }] } })
	})
})
