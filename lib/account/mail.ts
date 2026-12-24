import nodemailer, { type Transporter } from 'nodemailer'
import { OPERATOR } from '@/lib/legal'
import { SITE } from '@/lib/site'

let transporter: Transporter | null = null

function getTransporter(): Transporter {
	const port = Number(process.env.SMTP_PORT) || 587
	return (transporter ??= nodemailer.createTransport({
		host: process.env.SMTP_HOST,
		port,
		secure: port === 465,
		// Код и пароль от ящика без шифрования не отправляем. Исключение: заглушка почты на своей машине
		requireTLS: port !== 465 && process.env.SMTP_HOST !== 'localhost',
		auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD } : undefined,
		connectionTimeout: 10_000,
		greetingTimeout: 10_000,
		socketTimeout: 15_000
	}))
}

/** Письмо с кодом входа. Код в теме: его видно в уведомлении, письмо можно не открывать */
export async function sendCode(to: string, code: string): Promise<void> {
	const lines = [
		`Код для входа в личный кабинет ${SITE.name}: ${code}`,
		'Он действует 10 минут и подходит один раз.',
		'Если вы не запрашивали вход, ничего делать не нужно: без кода в кабинет не попасть.'
	]
	await getTransporter().sendMail({
		from: process.env.SMTP_FROM,
		replyTo: OPERATOR.email,
		to,
		subject: `${code}: код для входа в ${SITE.name}`,
		text: `${lines.join('\n\n')}\n\n${SITE.url}`,
		html: `<!doctype html><html lang="ru"><body style="margin:0;padding:24px;background:#fbfaf9;color:#141210;font:16px/1.5 Arial,sans-serif">
<div style="max-width:440px;margin:0 auto;padding:28px;background:#fff;border:1px solid #141210;border-radius:20px">
<p style="margin:0">Код для входа в личный кабинет <a href="${SITE.url}" style="color:inherit">${SITE.name}</a>:</p>
<p style="margin:16px 0;font-size:34px;font-weight:bold;letter-spacing:6px">${code}</p>
<p style="margin:0">${lines[1]}</p>
<p style="margin:16px 0 0;color:#6b6560;font-size:14px">${lines[2]}</p>
</div></body></html>`
	})
}
