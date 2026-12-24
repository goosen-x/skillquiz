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
const listeners = new Set<() => void>()

function isEntry(value: unknown): value is LocalEntry {
	const e = value as LocalEntry | null
	return typeof e?.quiz === 'string' && typeof e.code === 'string' && (e.at === null || typeof e.at === 'number')
}

const legacyKeys = () => Object.keys(localStorage).filter(key => key.startsWith(LEGACY))

function read(): State {
	try {
		const raw = localStorage.getItem(HISTORY)
		const list: unknown = raw
			? JSON.parse(raw)
			: legacyKeys().map(key => ({ quiz: key.slice(LEGACY.length), code: localStorage.getItem(key), at: null }))
		return { entries: Array.isArray(list) ? list.filter(isEntry) : [], account: localStorage.getItem(ACCOUNT) }
	} catch {
		return EMPTY
	}
}

const snapshot = () => (state ??= read())

function write(next: State) {
	state = next
	try {
		localStorage.setItem(HISTORY, JSON.stringify(next.entries))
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
	const response = await fetch(path, {
		method,
		cache: 'no-store',
		...(body !== undefined && { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
	}).catch(() => null)
	const data = await response?.json().catch(() => null)
	if (response?.ok && data) return data as T
	// Сеанс кончился: дальше работаем как без входа, история в браузере остаётся
	if (response?.status === 401) write({ ...snapshot(), account: null })
	throw new Error(data?.error ?? NO_CONNECTION)
}

const plain = ({ quiz, code, at }: HistoryEntry): HistoryEntry => ({ quiz, code, at })
export const entryKey = ({ quiz, code, at }: HistoryEntry) => `${quiz}:${code}:${at}`
const unsynced = () => snapshot().entries.filter(e => !e.synced)

/** Копия истории кабинета. Тест, который закончили, пока шёл запрос, не теряем */
function fromServer(rows: HistoryRow[], sent: HistoryEntry[], account: string): HistoryRow[] {
	const known = new Set([...sent, ...rows].map(entryKey))
	const added = unsynced().filter(e => !known.has(entryKey(e)))
	const copy = rows.map(row => ({ ...plain(row), synced: true }))
	write({ account, entries: [...added, ...copy].slice(0, MAX_ENTRIES) })
	return rows
}

/** Отправляет в кабинет то, чего там ещё нет, и забирает историю со всех устройств */
async function sync(): Promise<HistoryRow[]> {
	const sent = unsynced().map(plain)
	const { rows } = await call<{ rows: HistoryRow[] }>('POST', '/api/account/results', { items: sent })
	const { account } = snapshot()
	// Пока шёл запрос, человек мог выйти: чужому глазу историю на устройстве не оставляем
	return account === null ? [] : fromServer(rows, sent, account)
}

/** Работает ли на сайте вход. Заодно сверяет с сервером, вошёл ли человек */
export async function checkLogin(): Promise<boolean> {
	const { login, signedIn } = await call<{ login: boolean; signedIn: boolean }>('GET', '/api/account')
	const current = snapshot()
	if (signedIn !== (current.account !== null)) write({ ...current, account: signedIn ? '' : null })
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
	write({ account, entries: [{ quiz, code, at: Date.now() }, ...entries].slice(0, MAX_ENTRIES) })
	if (account !== null) sync().catch(() => undefined)
}

export async function removeResult(entry: HistoryEntry) {
	if (snapshot().account !== null) await call('DELETE', '/api/account/results', plain(entry))
	const current = snapshot()
	write({ ...current, entries: current.entries.filter(e => entryKey(e) !== entryKey(entry)) })
}

/** «Вернуть» после удаления */
export function restoreResult(entry: HistoryEntry) {
	const { entries, account } = snapshot()
	write({ account, entries: [plain(entry), ...entries] })
	if (account !== null) sync().catch(() => undefined)
}

export async function signIn(email: string, code: string): Promise<HistoryRow[]> {
	const sent = unsynced().map(plain)
	const { rows } = await call<{ rows: HistoryRow[] }>('POST', '/api/account/login', { email, code, items: sent })
	return fromServer(rows, sent, maskEmail(email))
}

/** Выход убирает с устройства то, что хранится в кабинете: телефон могут взять другие */
export async function signOut() {
	await call('POST', '/api/account/logout')
	write({ account: null, entries: unsynced() })
}

export async function deleteAccount() {
	await call('DELETE', '/api/account')
	write(EMPTY)
}

export function maskEmail(email: string): string {
	const [name, domain] = email.trim().split('@')
	return `${name.slice(0, 1)}•••@${domain}`
}
