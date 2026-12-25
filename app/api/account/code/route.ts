import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { hashEmail, newCode } from '@/lib/account/crypto'
import { fail, guarded, loginEnabled } from '@/lib/account/http'
import { sendCode } from '@/lib/account/mail'
import { activateCode, dropCode, saveCode } from '@/lib/account/store'
import { allow, clientIp, giveBack, spend, type Limit } from '@/lib/rate-limit'

const DAY = 24 * 60 * 60_000
/** Больше писем за сутки сайт не отправит. Число держим ниже суточного предела почтового ящика */
const MAILS_PER_DAY = 250

const schema = z.object({ email: z.string().trim().max(254).email(), agree: z.literal(true) })

/** Один ящик: метка после плюса, точки в имени и домены Яндекса его не меняют */
function inbox(email: string): string {
	const [name, domain] = email.toLowerCase().split('@')
	return `${name.replace(/\+.*/, '').replaceAll('.', '')}@${/^(ya|yandex)\.[a-z.]+$/.test(domain) ? 'yandex.ru' : domain}`
}

/** Отправляет код входа на почту. Ответ одинаковый и для нового адреса, и для знакомого */
export async function POST(request: NextRequest) {
	return guarded(request, async () => {
		if (!loginEnabled()) return fail('Вход пока не работает', 503)
		// Предел небольшой, чтобы один скрипт не занял все письма и не закрыл вход остальным
		if (!allow(`code:${clientIp(request)}`, 20, DAY)) return fail('Слишком много запросов. Попробуйте позже', 429)
		const parsed = schema.safeParse(await request.json().catch(() => null))
		if (!parsed.success) return fail('Проверьте адрес почты и согласие', 400)
		const { email } = parsed.data

		// Эти пределы считают письма, а не запросы: иначе пустыми запросами вход закроют всем
		const personal = `inbox:${hashEmail(inbox(email))}`
		const limits: Limit[] = [
			[personal, 10, DAY],
			['mails', MAILS_PER_DAY, DAY]
		]
		const full = spend(limits)
		if (full) {
			// Вход закрыт всем: узнать об этом надо из лога, а не из жалоб
			if (full === 'mails') console.error('account: письма на сегодня кончились, код никому не уходит')
			return fail('Писем с кодом сегодня уже много. Попробуйте позже', 429)
		}

		const emailHash = hashEmail(email)
		const code = newCode()
		let saved = false
		try {
			saved = await saveCode(emailHash, code)
		} finally {
			// Письма не будет: код недавно отправляли или недоступна база
			if (!saved) limits.forEach(([key]) => giveBack(key))
		}
		if (!saved) {
			return fail('Код уже отправлен. Новый можно запросить через минуту, а после пяти писем подряд через час', 429)
		}
		try {
			await sendCode(email, code)
		} catch (error) {
			// Текст ошибки не пишем: почтовый сервер повторяет в нём адрес человека
			const { code: reason, responseCode } = error as { code?: string; responseCode?: number }
			console.error('account: письмо с кодом не ушло', reason ?? 'без кода', responseCode ?? '')
			// Общий предел не возвращаем: почтовый сервис считает и отказы, из-за них он может закрыть ящик
			giveBack(personal)
			await dropCode(emailHash, code)
			return fail('Не получилось отправить письмо. Проверьте адрес и попробуйте ещё раз', 502)
		}
		await activateCode(emailHash, code)
		return NextResponse.json({ ok: true })
	})
}
