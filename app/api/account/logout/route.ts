import { NextRequest, NextResponse } from 'next/server'
import { guarded, sessionToken, setSession } from '@/lib/account/http'
import { signOut } from '@/lib/account/store'

export async function POST(request: NextRequest) {
	return guarded(async () => {
		await signOut(sessionToken(request))
		return setSession(NextResponse.json({ ok: true }), null)
	})
}
