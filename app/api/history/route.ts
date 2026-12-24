import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { entriesSchema, withSummaries } from '@/lib/account/summary'
import { allow, clientIp } from '@/lib/rate-limit'

/** Итоги для истории из браузера, без входа. Ничего не сохраняет: считает результат из кодов и отдаёт */
export async function POST(request: NextRequest) {
	if (!allow(`history:${clientIp(request)}`, 60, 60_000)) {
		return NextResponse.json({ error: 'Слишком много запросов' }, { status: 429 })
	}
	const parsed = z.object({ items: entriesSchema }).safeParse(await request.json().catch(() => null))
	if (!parsed.success) return NextResponse.json({ error: 'Некорректный запрос' }, { status: 400 })
	return NextResponse.json({ rows: withSummaries(parsed.data.items) })
}
