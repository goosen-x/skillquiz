import { NextResponse, type NextRequest } from 'next/server'
import { isDbUnavailableError } from '@/lib/db'
import { findAccount, SESSION_DAYS } from './store'

/** С префиксом __Host- cookie не подменит ни поддомен, ни страница по http. Без https он не работает */
const SESSION_COOKIE = process.env.NODE_ENV === 'production' ? '__Host-sq_session' : 'sq_session'

/** Вход работает, только когда на сервере заданы почта и ключ. Без них кабинет живёт в браузере */
export function loginEnabled(): boolean {
	return Boolean(process.env.SMTP_HOST && process.env.SMTP_FROM && (process.env.ACCOUNT_SECRET ?? '').length >= 32)
}

export function fail(error: string, status: number) {
	return NextResponse.json({ error }, { status })
}

export const sessionToken = (request: NextRequest) => request.cookies.get(SESSION_COOKIE)?.value

/** Чей кабинет открыт. Если вход потом выключили, вошедшие по-прежнему видят свою историю и могут её удалить */
export const currentAccount = (request: NextRequest): Promise<string | null> => findAccount(sessionToken(request))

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

/** Форма на чужом сайте могла бы войти за человека в чужой кабинет: SameSite=Lax ставить cookie не мешает */
function fromOtherSite(request: NextRequest): boolean {
	const origin = request.headers.get('origin')
	return origin !== null && origin.replace(/^https?:\/\//, '') !== request.headers.get('host')
}

/**
 * Обёртка всех запросов кабинета. Чужому сайту отказывает. База недоступна или запрос упал:
 * человек видит понятный ответ, подробности остаются в логе
 */
export async function guarded(request: NextRequest, run: () => Promise<NextResponse>): Promise<NextResponse> {
	if (fromOtherSite(request)) return fail('Откройте кабинет на нашем сайте и попробуйте ещё раз', 403)
	try {
		return await run()
	} catch (error) {
		if (!isDbUnavailableError(error)) console.error('account: ошибка', error)
		return fail('Кабинет сейчас недоступен. Попробуйте через минуту', 503)
	}
}
