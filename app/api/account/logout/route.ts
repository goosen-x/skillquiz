import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { currentAccount, guarded, sessionToken, setSession } from '@/lib/account/http'
import { addResults, signOut } from '@/lib/account/store'
import { entriesSchema, validEntries } from '@/lib/account/summary'

/** Что ещё не успело уйти в кабинет */
const schema = z.object({ items: entriesSchema })

/** Забирает в кабинет последние результаты и закрывает сеанс. saved: они записаны, с устройства их можно стереть */
export async function POST(request: NextRequest) {
	return guarded(request, async () => {
		const parsed = schema.safeParse(await request.json().catch(() => null))
		let saved = false
		try {
			const id = await currentAccount(request)
			if (id && parsed.success) {
				await addResults(id, validEntries(parsed.data.items))
				saved = true
			}
			await signOut(sessionToken(request))
		} catch (error) {
			// База недоступна: cookie всё равно убираем, человек может уходить с чужого устройства
			console.error('account: сеанс остался в базе', error)
		}
		return setSession(NextResponse.json({ saved }), null)
	})
}
