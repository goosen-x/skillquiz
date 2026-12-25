import { NextRequest, NextResponse } from 'next/server'
import { currentAccount, fail, guarded, loginEnabled, setSession } from '@/lib/account/http'
import { deleteAccount } from '@/lib/account/store'

export const dynamic = 'force-dynamic'

/** Работает ли здесь вход и вошёл ли человек */
export async function GET(request: NextRequest) {
	return guarded(request, async () =>
		NextResponse.json({ login: loginEnabled(), signedIn: (await currentAccount(request)) !== null })
	)
}

/** Удалить кабинет вместе со всеми результатами */
export async function DELETE(request: NextRequest) {
	return guarded(request, async () => {
		const id = await currentAccount(request)
		if (!id) return fail('Войдите в кабинет ещё раз', 401)
		await deleteAccount(id)
		return setSession(NextResponse.json({ ok: true }), null)
	})
}
