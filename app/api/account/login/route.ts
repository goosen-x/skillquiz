import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { hashEmail } from '@/lib/account/crypto'
import { fail, guarded, loginEnabled, setSession } from '@/lib/account/http'
import { addResults, checkCode, listResults, signIn } from '@/lib/account/store'
import { entriesSchema, validEntries, withSummaries } from '@/lib/account/summary'
import { CONSENT_VERSION } from '@/lib/account/types'
import { allow, clientIp } from '@/lib/rate-limit'

const schema = z.object({
	email: z.string().trim().max(254).email(),
	code: z.string().regex(/^\d{6}$/),
	/** Что человек прошёл в этом браузере до входа */
	items: entriesSchema
})

/** Проверяет код, открывает кабинет и переносит в него историю браузера */
export async function POST(request: NextRequest) {
	return guarded(request, async () => {
		if (!loginEnabled()) return fail('Вход пока не работает', 503)
		if (!allow(`login:${clientIp(request)}`, 30, 10 * 60_000)) {
			return fail('Слишком много попыток. Попробуйте через десять минут', 429)
		}
		const parsed = schema.safeParse(await request.json().catch(() => null))
		if (!parsed.success) return fail('Введите шесть цифр из письма', 400)
		const { email, code, items } = parsed.data

		const emailHash = hashEmail(email)
		if (!(await checkCode(emailHash, code))) {
			return fail('Код не подошёл или устарел. Проверьте письмо или запросите новый', 400)
		}
		const { accountId, token } = await signIn(emailHash, CONSENT_VERSION)
		await addResults(accountId, validEntries(items))
		const rows = withSummaries(await listResults(accountId))
		return setSession(NextResponse.json({ rows }), token)
	})
}
