import { createHash, createHmac, randomBytes, randomInt, timingSafeEqual } from 'crypto'

/**
 * Адрес почты в базу не пишем. Кабинет находится по HMAC адреса с ключом
 * ACCOUNT_SECRET: база без ключа не говорит, чьи это результаты.
 * Ключ терять нельзя: без него никто не войдёт в свой старый кабинет.
 */
function hmac(purpose: 'email' | 'code', value: string): string {
	const secret = process.env.ACCOUNT_SECRET
	if (!secret || secret.length < 32) throw new Error('ACCOUNT_SECRET не задан или короче 32 знаков')
	return createHmac('sha256', secret).update(`${purpose}:${value}`).digest('hex')
}

export const hashEmail = (email: string) => hmac('email', email.trim().toLowerCase())

export const newCode = () => String(randomInt(1_000_000)).padStart(6, '0')
export const hashCode = (emailHash: string, code: string) => hmac('code', `${emailHash}:${code}`)

export const newToken = () => randomBytes(32).toString('base64url')
/** Токен случайный и длинный, ключ для отпечатка не нужен */
export const hashToken = (token: string) => createHash('sha256').update(token).digest('hex')

export function same(a: string, b: string): boolean {
	const x = Buffer.from(a)
	const y = Buffer.from(b)
	return x.length === y.length && timingSafeEqual(x, y)
}
