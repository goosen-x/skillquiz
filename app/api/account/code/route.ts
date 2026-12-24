import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { hashEmail, newCode } from '@/lib/account/crypto'
import { fail, guarded, loginEnabled } from '@/lib/account/http'
import { sendCode } from '@/lib/account/mail'
import { dropCode, saveCode } from '@/lib/account/store'
import { allow, clientIp } from '@/lib/rate-limit'

const HOUR = 60 * 60_000
const schema = z.object({ email: z.string().trim().max(254).email(), agree: z.literal(true) })

/** Отправляет код входа на почту. Ответ одинаковый и для нового адреса, и для знакомого */
export async function POST(request: NextRequest) {
	if (!loginEnabled()) return fail('Вход пока не работает', 503)
	// Второй предел общий: чужой скрипт не должен разослать письма с нашего ящика
	if (!allow(`code:${clientIp(request)}`, 30, HOUR) || !allow('code:all', 200, HOUR)) {
		return fail('Слишком много запросов. Попробуйте через час', 429)
	}
	const parsed = schema.safeParse(await request.json().catch(() => null))
	if (!parsed.success) return fail('Проверьте адрес почты и согласие', 400)
	const { email } = parsed.data

	return guarded(async () => {
		const emailHash = hashEmail(email)
		const code = newCode()
		if (!(await saveCode(emailHash, code))) {
			return fail('Код уже отправлен. Новый можно запросить через минуту, а после пяти писем подряд через час', 429)
		}
		try {
			await sendCode(email, code)
		} catch (error) {
			// Текст ошибки не пишем: почтовый сервер повторяет в нём адрес человека
			const { code: reason, responseCode } = error as { code?: string; responseCode?: number }
			console.error('account: письмо с кодом не ушло', reason ?? 'без кода', responseCode ?? '')
			await dropCode(emailHash)
			return fail('Не получилось отправить письмо. Проверьте адрес и попробуйте ещё раз', 502)
		}
		return NextResponse.json({ ok: true })
	})
}
