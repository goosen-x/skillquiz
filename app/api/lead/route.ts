import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { submitLead } from '@/lib/leads/lead-message'
import { telegramFetch } from '@/lib/leads/telegram-fetch'
import { allow } from '@/lib/rate-limit'
import { SITE } from '@/lib/site'

const schema = z.object({
	name: z.string().trim().min(1).max(100),
	phone: z
		.string()
		.trim()
		.max(30)
		.regex(/^[\d\s+()-]+$/)
		.refine(v => v.replace(/\D/g, '').length >= 10),
	message: z.string().trim().max(3000).optional(),
	agree: z.literal(true),
	/** Скрытое поле: люди его не видят, заполняют только боты */
	company: z.string().optional(),
	attribution: z.unknown().optional()
})

/** Заявка на разработку теста: общая база и бот заявок GooseLabs */
export async function POST(request: NextRequest) {
	const ip = request.headers.get('x-real-ip') ?? request.headers.get('x-forwarded-for')?.split(',')[0] ?? 'local'
	if (!allow(`lead:${ip}`, 5, 10 * 60_000)) {
		return NextResponse.json({ error: 'Слишком много заявок подряд. Попробуйте через десять минут' }, { status: 429 })
	}
	const parsed = schema.safeParse(await request.json().catch(() => null))
	if (!parsed.success) {
		return NextResponse.json({ error: 'Проверьте имя, телефон и согласие' }, { status: 400 })
	}
	const { name, phone, message, company, attribution } = parsed.data
	if (company) return NextResponse.json({ ok: true })

	const ok = await submitLead(
		{
			site: SITE.domain,
			siteTag: 'skillquiz',
			form: 'Разработка теста или квиза',
			formTag: 'quiz_dev',
			fields: [
				['Имя', name],
				['Телефон', phone],
				['Какой тест нужен', message]
			],
			contact: { name, phone, message },
			attribution
		},
		telegramFetch
	)
	return ok
		? NextResponse.json({ ok: true })
		: NextResponse.json({ error: 'Не получилось отправить. Напишите нам в Telegram @gooselabs' }, { status: 503 })
}
