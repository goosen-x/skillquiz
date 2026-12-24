import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { currentAccount, fail, guarded } from '@/lib/account/http'
import { addResults, listResults, removeResult } from '@/lib/account/store'
import { entriesSchema, entrySchema, validEntries, withSummaries } from '@/lib/account/summary'
import { allow, clientIp } from '@/lib/rate-limit'

const SIGN_IN = 'Войдите в кабинет ещё раз'

/** Принимает новые прохождения и отдаёт всю историю кабинета с итогами */
export async function POST(request: NextRequest) {
	return guarded(request, async () => {
		if (!allow(`account:${clientIp(request)}`, 60, 60_000)) return fail('Слишком много запросов', 429)
		const parsed = z.object({ items: entriesSchema }).safeParse(await request.json().catch(() => null))
		if (!parsed.success) return fail('Некорректный запрос', 400)
		const id = await currentAccount(request)
		if (!id) return fail(SIGN_IN, 401)
		await addResults(id, validEntries(parsed.data.items))
		return NextResponse.json({ rows: withSummaries(await listResults(id)) })
	})
}

/** Удалить одно прохождение */
export async function DELETE(request: NextRequest) {
	return guarded(request, async () => {
		const parsed = entrySchema.safeParse(await request.json().catch(() => null))
		if (!parsed.success) return fail('Некорректный запрос', 400)
		const id = await currentAccount(request)
		if (!id) return fail(SIGN_IN, 401)
		await removeResult(id, parsed.data)
		return NextResponse.json({ ok: true })
	})
}
