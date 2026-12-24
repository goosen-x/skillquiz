// Проверка сайта снаружи после выкладки: node scripts/check-environment.mjs <адрес> <preview|production> <релиз>
import assert from 'node:assert/strict'

const [base, target, release] = process.argv.slice(2)
assert(['preview', 'production'].includes(target), 'окружение: preview или production')
const preview = target === 'preview'

async function get(path) {
	const res = await fetch(new URL(path, base), { redirect: 'manual', signal: AbortSignal.timeout(15000) })
	assert.equal(res.status, 200, path)
	// Превью закрыто от поиска целиком, на проде закрывать страницы нельзя
	assert.equal(/noindex/.test(res.headers.get('x-robots-tag') ?? ''), preview, `X-Robots-Tag: ${path}`)
	return res.text()
}

const health = JSON.parse(await get('/api/health'))
assert.equal(health.ok, true, 'health')
assert.equal(health.release, release, 'релиз')

const home = await get('/')
assert(home.includes(`<link rel="canonical" href="${new URL(base).origin}`), 'canonical указывает на другой адрес')
assert.equal(home.includes('mc.yandex.ru'), !preview, 'Метрика должна быть только на проде')

for (const path of ['/tests', '/tests/stress-level', '/blog', '/account']) await get(path)

const account = JSON.parse(await get('/api/account'))
assert.equal(account.signedIn, false, 'кабинет без cookie')

const robots = await get('/robots.txt')
assert.equal(/^Disallow: \/$/m.test(robots), preview, 'robots.txt')

console.log(`${target}: ${base} работает на ${release}`)
