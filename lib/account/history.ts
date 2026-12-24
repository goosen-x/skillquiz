'use client'

import { useSyncExternalStore } from 'react'
import { MAX_ENTRIES, type HistoryEntry, type HistoryRow } from './types'

/**
 * История тестов в браузере. Вход для неё не нужен. Если человек вошёл в кабинет, главной
 * считается история на сервере, а здесь лежит её копия: отметки «Пройден» видны сразу.
 */

const HISTORY = 'sq:history'
const ACCOUNT = 'sq:account'
/** До кабинета хранился только последний код каждого теста, без даты */
const LEGACY = 'sq:last:'

export interface LocalEntry extends HistoryEntry {
	/** Уже лежит в кабинете на сервере */
	synced?: boolean
}

interface State {
	/** Сначала новые */
	entries: LocalEntry[]
	/** Под какой почтой вошли: «a•••@mail.ru». Пустая строка: вошли, но подсказка потерялась. null: не вошли */
	account: string | null
}

const EMPTY: State = { entries: [], account: null }
let state: State | null = null
/** Растёт при входе и выходе: так узнаём ответ, который пришёл из прошлого сеанса */
let session = 0
const listeners = new Set<() => void>()

function isEntry(value: unknown): value is LocalEntry {
	const e = value as LocalEntry | null
	return typeof e?.quiz === 'string' && typeof e.code === 'string' && (e.at === null || Number.isInteger(e.at))
}

const legacyKeys = () => Object.keys(localStorage).filter(key => key.startsWith(LEGACY))

function read(): State {
	try {
		const raw = localStorage.getItem(HISTORY)
		const list: unknown = raw
			? JSON.parse(raw)
			: legacyKeys().map(key => ({ quiz: key.slice(LEGACY.length), code: localStorage.getItem(key), at: null }))
		const entries = Array.isArray(list) ? list.filter(isEntry).slice(0, MAX_ENTRIES) : []
		return { entries, account: localStorage.getItem(ACCOUNT) }
	} catch {
		return EMPTY
	}
}

const snapshot = () => (state ??= read())

function write(next: State) {
	if (next.account !== snapshot().account) session++
	state = { ...next, entries: next.entries.slice(0, MAX_ENTRIES) }
	try {
		localStorage.setItem(HISTORY, JSON.stringify(state.entries))
		if (next.account === null) localStorage.removeItem(ACCOUNT)
		else localStorage.setItem(ACCOUNT, next.account)
		legacyKeys().forEach(key => localStorage.removeItem(key))
	} catch {
		// приватный режим: история проживёт до перезагрузки
	}
	listeners.forEach(listener => listener())
}

if (typeof window !== 'undefined') {
	// Тест закончили или вышли из кабинета в соседней вкладке
	window.addEventListener('storage', ({ key }) => {
		if (key !== null && key !== HISTORY && key !== ACCOUNT) return
		if (key !== HISTORY) session++
		state = null
		listeners.forEach(listener => listener())
	})
}

function subscribe(listener: () => void) {
	listeners.add(listener)
	return () => {
		listeners.delete(listener)
	}
}

export const useHistory = () => useSyncExternalStore(subscribe, snapshot, () => EMPTY)

/* ------------------------------------------------------------------ */
/* Запросы                                                              */
/* ------------------------------------------------------------------ */

const NO_CONNECTION = 'Нет связи. Проверьте интернет и попробуйте ещё раз'

/** Ошибка с текстом для человека */
export async function call<T>(method: string, path: string, body?: unknown): Promise<T> {
	const started = session
	const response = await fetch(path, {
		method,
		cache: 'no-store',
		// Очередь запросов не должна ждать зависший дольше этого
		signal: AbortSignal.timeout?.(30_000),
		...(body !== undefined && { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
	}).catch(() => null)
	const data = await response?.json().catch(() => null)
	if (response?.ok && data) return data as T
	if (response?.status === 401 && session === started) forget()
	throw new Error(data?.error ?? NO_CONNECTION)
}

const plain = ({ quiz, code, at }: HistoryEntry): HistoryEntry => ({ quiz, code, at })
export const entryKey = ({ quiz, code, at }: HistoryEntry) => `${quiz}:${code}:${at}`
const unsynced = () => snapshot().entries.filter(e => !e.synced)

/** Сеанса больше нет: копию кабинета с устройства убираем, остаётся только то, чего в кабинете нет */
function forget(saved: HistoryEntry[] = []) {
	const known = new Set(saved.map(entryKey))
	write({ account: null, entries: unsynced().filter(e => !known.has(entryKey(e))) })
}

/** Отправка и удаление идут по очереди: опоздавший ответ не вернёт удалённое и не сотрёт новое */
let last: Promise<unknown> = Promise.resolve()
function inTurn<T>(job: () => Promise<T>): Promise<T> {
	const next = last.then(job, job)
	last = next
	return next
}

/** Копия истории кабинета. Тест, который закончили, пока шёл запрос, не теряем */
function fromServer(rows: HistoryRow[], sent: HistoryEntry[], account: string): HistoryRow[] {
	const known = new Set([...sent, ...rows].map(entryKey))
	const added = unsynced().filter(e => !known.has(entryKey(e)))
	const copy = rows.map(row => ({ ...plain(row), synced: true }))
	write({ account, entries: [...added, ...copy] })
	return rows
}

/** Отправляет в кабинет то, чего там ещё нет, и забирает историю со всех устройств */
const sync = () =>
	inTurn(async (): Promise<HistoryRow[]> => {
		const { account } = snapshot()
		if (account === null) return []
		const started = session
		const sent = unsynced().map(plain)
		const { rows } = await call<{ rows: HistoryRow[] }>('POST', '/api/account/results', { items: sent })
		// Пока шёл запрос, человек мог выйти или войти с другой почтой: историю прежнего кабинета не показываем
		return session === started ? fromServer(rows, sent, account) : []
	})

/** Работает ли на сайте вход. Заодно сверяет с сервером, вошёл ли человек */
export async function checkLogin(): Promise<boolean> {
	const started = session
	const { login, signedIn } = await call<{ login: boolean; signedIn: boolean }>('GET', '/api/account')
	// Пока шёл запрос, человек вошёл или вышел: ответ уже устарел
	if (session !== started) return login
	const current = snapshot()
	if (signedIn && current.account === null) write({ ...current, account: '' })
	// Кабинет удалили с другого устройства или прошло полгода
	if (!signedIn && current.account !== null) forget()
	return login
}

/** История с итогами: из кабинета, если человек вошёл, иначе по кодам из браузера */
export async function loadRows(): Promise<HistoryRow[]> {
	const { account, entries } = snapshot()
	if (account !== null) return sync()
	if (!entries.length) return []
	return (await call<{ rows: HistoryRow[] }>('POST', '/api/history', { items: entries.map(plain) })).rows
}

/** Записывает прохождение. Не получилось отправить в кабинет: уйдёт, когда его откроют */
export function addResult(quiz: string, code: string) {
	const { entries, account } = snapshot()
	write({ account, entries: [{ quiz, code, at: Date.now() }, ...entries] })
	if (account !== null) sync().catch(() => undefined)
}

export function removeResult(entry: HistoryEntry) {
	const started = session
	return inTurn(async () => {
		// Вышли, удалили кабинет или кончился сеанс. Запись могла остаться там: «удалён» было бы неправдой
		if (session !== started) {
			throw new Error('Кабинет закрылся раньше, чем результат удалился. Если он там остался, войдите и удалите его ещё раз')
		}
		if (snapshot().account !== null) await call('DELETE', '/api/account/results', plain(entry))
		const current = snapshot()
		write({ ...current, entries: current.entries.filter(e => entryKey(e) !== entryKey(entry)) })
	})
}

/** «Вернуть» после удаления */
export function restoreResult(entry: HistoryEntry) {
	const { entries, account } = snapshot()
	if (entries.some(e => entryKey(e) === entryKey(entry))) return
	write({ account, entries: [plain(entry), ...entries] })
	if (account !== null) sync().catch(() => undefined)
}

export async function signIn(email: string, code: string): Promise<HistoryRow[]> {
	const sent = unsynced().map(plain)
	const { rows } = await call<{ rows: HistoryRow[] }>('POST', '/api/account/login', { email, code, items: sent })
	return fromServer(rows, sent, maskEmail(email))
}

/**
 * Выход убирает историю с устройства: телефон могут взять другие. Чего в кабинете ещё нет, уходит вместе с запросом.
 * Очереди не ждёт: человек может сразу закрыть вкладку. false: в кабинет попало не всё, остаток лежит в браузере
 */
export async function signOut(): Promise<boolean> {
	const items = unsynced().map(plain)
	const { saved } = await call<{ saved: boolean }>('POST', '/api/account/logout', { items })
	forget(saved ? items : [])
	return !snapshot().entries.length
}

export async function deleteAccount() {
	await call('DELETE', '/api/account')
	write(EMPTY)
}

export function maskEmail(email: string): string {
	const [name, domain] = email.trim().split('@')
	return `${name.slice(0, 1)}•••@${domain}`
}
