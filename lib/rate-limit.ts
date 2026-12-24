/** Адрес посетителя: его передаёт nginx */
export function clientIp(request: Request): string {
	return request.headers.get('x-real-ip') ?? request.headers.get('x-forwarded-for')?.split(',')[0] ?? 'local'
}

export type Limit = [key: string, limit: number, windowMs: number]

/** Простое ограничение частоты в памяти процесса (один контейнер) */
const hits = new Map<string, number[]>()

/** Списывает попытку по всем пределам сразу. Исчерпан хоть один: остальные не тратятся */
export function allowAll(limits: Limit[]): boolean {
	const now = Date.now()
	const recent = limits.map(([key, , windowMs]) => (hits.get(key) ?? []).filter(t => now - t < windowMs))
	const ok = limits.every(([, limit], i) => recent[i].length < limit)
	limits.forEach(([key], i) => hits.set(key, ok ? [...recent[i], now] : recent[i]))
	if (hits.size > 10_000) hits.clear()
	return ok
}

export const allow = (...limit: Limit) => allowAll([limit])

/** Возвращает попытку, которую списали зря */
export function giveBack(key: string) {
	hits.get(key)?.pop()
}
