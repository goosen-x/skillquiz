import { NextRequest, NextResponse } from 'next/server'
import { afterEach, expect, it, vi } from 'vitest'

afterEach(() => vi.unstubAllEnvs())

it('на сайте cookie входа не подменит ни поддомен, ни страница по http', async () => {
	vi.stubEnv('NODE_ENV', 'production')
	vi.resetModules()
	const { sessionToken, setSession } = await import('@/lib/account/http')
	const cookie = setSession(NextResponse.json({}), 'token').headers.get('set-cookie')!
	expect(cookie).toMatch(/^__Host-sq_session=token; Path=\/;/)
	expect(cookie).toContain('; Secure')
	expect(cookie).toContain('; HttpOnly')
	expect(cookie, 'с Domain браузер не примет префикс __Host-').not.toContain('Domain')

	const read = (name: string) => sessionToken(new NextRequest('https://skillquiz.ru', { headers: { cookie: `${name}=token` } }))
	expect(read('__Host-sq_session')).toBe('token')
	expect(read('sq_session'), 'без префикса её мог поставить кто угодно').toBeUndefined()
})
