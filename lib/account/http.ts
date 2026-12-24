import { NextResponse, type NextRequest } from 'next/server'
import { isDbUnavailableError } from '@/lib/db'
import { findAccount, SESSION_DAYS } from './store'

const SESSION_COOKIE = 'sq_session'

/** Вход работает, только когда на сервере заданы почта и ключ. Без них кабинет живёт в браузере */
export function loginEnabled(): boolean {
	return Boolean(process.env.SMTP_HOST && process.env.SMTP_FROM && (process.env.ACCOUNT_SECRET ?? '').length >= 32)
}

export function fail(error: string, status: number) {
	return NextResponse.json({ error }, { status })
}

export const sessionToken = (request: NextRequest) => request.cookies.get(SESSION_COOKIE)?.value

export async function currentAccount(request: NextRequest): Promise<string | null> {
	return loginEnabled() ? findAccount(sessionToken(request)) : null
}

/** token = null: выход, cookie удаляется */
export function setSession(response: NextResponse, token: string | null) {
	response.cookies.set(SESSION_COOKIE, token ?? '', {
		httpOnly: true,
		secure: process.env.NODE_ENV === 'production',
		sameSite: 'lax',
		path: '/',
		maxAge: token ? SESSION_DAYS * 24 * 3600 : 0
	})
	return response
}

/** База недоступна или запрос упал: человек видит понятный ответ, подробности остаются в логе */
export async function guarded(run: () => Promise<NextResponse>): Promise<NextResponse> {
	try {
		return await run()
	} catch (error) {
		if (!isDbUnavailableError(error)) console.error('account: ошибка', error)
		return fail('Кабинет сейчас недоступен. Попробуйте через минуту', 503)
	}
}
