import { getDb } from '@/lib/db'
import { hashCode, hashToken, newToken, same } from './crypto'
import { MAX_ENTRIES, type HistoryEntry } from './types'

const CODE_ATTEMPTS = 5
const CODES_PER_HOUR = 5

export const SESSION_DAYS = 180

/* ------------------------------------------------------------------ */
/* Код входа                                                            */
/* ------------------------------------------------------------------ */

/**
 * Записывает новый код. Подойдёт он только после activateCode, иначе код из неушедшего письма
 * можно подбирать. false: письмо на этот адрес уходило только что или их было много
 */
export async function saveCode(emailHash: string, code: string): Promise<boolean> {
	const db = await getDb()
	const { rowCount } = await db.query(
		`INSERT INTO account_codes AS c (email_hash, code_hash, expires_at)
		 VALUES ($1, $2, now())
		 ON CONFLICT (email_hash) DO UPDATE SET
			code_hash = EXCLUDED.code_hash,
			expires_at = EXCLUDED.expires_at,
			attempts = 0,
			sent_at = now(),
			sent_count = CASE WHEN c.window_at < now() - interval '1 hour' THEN 1 ELSE c.sent_count + 1 END,
			window_at = CASE WHEN c.window_at < now() - interval '1 hour' THEN now() ELSE c.window_at END
		 WHERE c.sent_at < now() - interval '50 seconds'
			AND (c.window_at < now() - interval '1 hour' OR c.sent_count < $3)`,
		[emailHash, hashCode(emailHash, code), CODES_PER_HOUR]
	)
	return rowCount === 1
}

/** Письмо ушло: с этой минуты код действует */
export async function activateCode(emailHash: string, code: string): Promise<void> {
	const db = await getDb()
	await db.query(
		`UPDATE account_codes SET expires_at = now() + interval '10 minutes' WHERE email_hash = $1 AND code_hash = $2`,
		[emailHash, hashCode(emailHash, code)]
	)
}

/** Письмо не ушло: код убираем, чтобы человек мог сразу попросить новый */
export async function dropCode(emailHash: string, code: string): Promise<void> {
	const db = await getDb()
	await db.query('DELETE FROM account_codes WHERE email_hash = $1 AND code_hash = $2', [emailHash, hashCode(emailHash, code)])
}

/** Проверяет код. Попытка списывается до сравнения, верный код срабатывает один раз */
export async function checkCode(emailHash: string, code: string): Promise<boolean> {
	const db = await getDb()
	const { rows } = await db.query<{ code_hash: string }>(
		`UPDATE account_codes SET attempts = attempts + 1
		 WHERE email_hash = $1 AND expires_at > now() AND attempts < $2
		 RETURNING code_hash`,
		[emailHash, CODE_ATTEMPTS]
	)
	if (!rows[0] || !same(rows[0].code_hash, hashCode(emailHash, code))) return false
	const used = await db.query('DELETE FROM account_codes WHERE email_hash = $1 AND code_hash = $2', [
		emailHash,
		rows[0].code_hash
	])
	return used.rowCount === 1
}

/* ------------------------------------------------------------------ */
/* Кабинет и вход                                                       */
/* ------------------------------------------------------------------ */

/** Находит кабинет по адресу или заводит новый и начинает сеанс. Возвращает токен для cookie */
export async function signIn(emailHash: string, consentVersion: string): Promise<{ accountId: string; token: string }> {
	const db = await getDb()
	// Заодно чистим просроченное: отдельной задачи по расписанию у сайта нет
	await db.query(`DELETE FROM account_codes WHERE expires_at < now() - interval '1 day'`)
	await db.query('DELETE FROM account_sessions WHERE expires_at < now()')
	await db.query(`DELETE FROM accounts WHERE last_seen_at < now() - interval '3 years'`)

	const { rows } = await db.query<{ id: string }>(
		`INSERT INTO accounts (email_hash, consent_at, consent_version) VALUES ($1, now(), $2)
		 ON CONFLICT (email_hash) DO UPDATE SET
			consent_at = now(), consent_version = EXCLUDED.consent_version, last_seen_at = now()
		 RETURNING id`,
		[emailHash, consentVersion]
	)
	const accountId = rows[0].id
	const token = newToken()
	await db.query(
		`INSERT INTO account_sessions (token_hash, account_id, expires_at)
		 VALUES ($1, $2, now() + make_interval(days => $3))`,
		[hashToken(token), accountId, SESSION_DAYS]
	)
	return { accountId, token }
}

/** Чей это сеанс. null: токена нет, он чужой или просрочен */
export async function findAccount(token: string | undefined): Promise<string | null> {
	if (!token) return null
	const db = await getDb()
	const { rows } = await db.query<{ account_id: string }>(
		'SELECT account_id FROM account_sessions WHERE token_hash = $1 AND expires_at > now()',
		[hashToken(token)]
	)
	const id = rows[0]?.account_id ?? null
	if (id) {
		await db.query(
			`UPDATE accounts SET last_seen_at = now() WHERE id = $1 AND last_seen_at < now() - interval '1 day'`,
			[id]
		)
	}
	return id
}

export async function signOut(token: string | undefined): Promise<void> {
	if (!token) return
	const db = await getDb()
	await db.query('DELETE FROM account_sessions WHERE token_hash = $1', [hashToken(token)])
}

/** Удаляет кабинет вместе с результатами и всеми сеансами (ON DELETE CASCADE) */
export async function deleteAccount(accountId: string): Promise<void> {
	const db = await getDb()
	await db.query('DELETE FROM accounts WHERE id = $1', [accountId])
}

/* ------------------------------------------------------------------ */
/* История                                                              */
/* ------------------------------------------------------------------ */

const toDate = (at: number | null) => (at === null ? null : new Date(at))

/**
 * Добавляет прохождения. Повторы не удваиваются, поэтому одно и то же можно прислать дважды.
 * Храним столько же, сколько браузер: новые вытесняют самые старые
 */
export async function addResults(accountId: string, items: HistoryEntry[]): Promise<void> {
	if (!items.length) return
	const db = await getDb()
	await db.query(
		`INSERT INTO account_results (account_id, quiz, code, taken_at)
		 SELECT $1, x.quiz, x.code, x.taken_at
		 FROM unnest($2::text[], $3::text[], $4::timestamptz[]) AS x (quiz, code, taken_at)
		 ON CONFLICT DO NOTHING`,
		[accountId, items.map(i => i.quiz), items.map(i => i.code), items.map(i => toDate(i.at))]
	)
	await db.query(
		`DELETE FROM account_results WHERE id IN (
			SELECT id FROM account_results WHERE account_id = $1
			ORDER BY taken_at DESC NULLS LAST, id DESC OFFSET $2
		)`,
		[accountId, MAX_ENTRIES]
	)
}

export async function listResults(accountId: string): Promise<HistoryEntry[]> {
	const db = await getDb()
	const { rows } = await db.query<{ quiz: string; code: string; taken_at: Date | null }>(
		`SELECT quiz, code, taken_at FROM account_results
		 WHERE account_id = $1 ORDER BY taken_at DESC NULLS LAST, id DESC`,
		[accountId]
	)
	return rows.map(r => ({ quiz: r.quiz, code: r.code, at: r.taken_at?.getTime() ?? null }))
}

export async function removeResult(accountId: string, item: HistoryEntry): Promise<void> {
	const db = await getDb()
	await db.query(
		`DELETE FROM account_results
		 WHERE account_id = $1 AND quiz = $2 AND code = $3 AND taken_at IS NOT DISTINCT FROM $4`,
		[accountId, item.quiz, item.code, toDate(item.at)]
	)
}
