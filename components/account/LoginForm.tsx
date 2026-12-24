import { useEffect, useState, type FormEvent } from 'react'
import Link from 'next/link'
import { ArrowRight, Loader2 } from 'lucide-react'
import { Button } from '@/components/gooseui/button'
import { Checkbox } from '@/components/gooseui/checkbox'
import { Field, FieldError, FieldLabel } from '@/components/gooseui/field'
import { Input } from '@/components/gooseui/input'
import { call, maskEmail, signIn } from '@/lib/account/history'
import type { HistoryRow } from '@/lib/account/types'

/** Сервер шлёт новый код не чаще раза в минуту */
const RESEND_AFTER = 60
const LINK = 'underline underline-offset-2'
const BUTTON = 'h-12 w-full border text-base font-semibold'

/** Вход по почте: адрес, потом код из письма. Пароля нет */
export function LoginForm({ onSignIn }: { onSignIn: (rows: HistoryRow[]) => void }) {
	const [step, setStep] = useState<'email' | 'code'>('email')
	const [email, setEmail] = useState('')
	const [busy, setBusy] = useState(false)
	const [error, setError] = useState('')
	const [wait, setWait] = useState(0)

	useEffect(() => {
		if (wait === 0) return
		const timer = setTimeout(() => setWait(wait - 1), 1000)
		return () => clearTimeout(timer)
	}, [wait])

	async function run(task: () => Promise<void>) {
		setBusy(true)
		setError('')
		try {
			await task()
		} catch (e) {
			setError((e as Error).message)
		} finally {
			setBusy(false)
		}
	}

	const requestCode = () =>
		run(async () => {
			await call('POST', '/api/account/code', { email, agree: true })
			setStep('code')
			setWait(RESEND_AFTER)
		})

	function submit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault()
		if (busy) return
		if (step === 'email') {
			// Письмо открывали в другом приложении, и браузер успел перезагрузить страницу
			const { submitter } = event.nativeEvent as SubmitEvent
			if (submitter?.hasAttribute('data-have-code')) {
				setError('')
				setStep('code')
			} else requestCode()
			return
		}
		const code = String(new FormData(event.currentTarget).get('code')).replace(/\D/g, '')
		run(async () => onSignIn(await signIn(email, code)))
	}

	const problem = error && (
		<p role='alert' className='mt-3 text-sm font-medium text-destructive'>
			{error}
		</p>
	)
	const icon = busy ? (
		<Loader2 className='size-5 animate-spin' aria-hidden='true' />
	) : (
		<ArrowRight className='size-5' aria-hidden='true' />
	)

	if (step === 'code') {
		return (
			<form onSubmit={submit} className='mt-4'>
				<p role='status' className='text-sm leading-relaxed'>
					Отправили код на <span className='font-semibold break-all'>{maskEmail(email)}</span>. Он действует 10 минут. Если письма
					нет, проверьте папку «Спам»
				</p>
				<Field className='mt-4'>
					<FieldLabel htmlFor='account-code' className='font-semibold group-has-[:required]/field:after:content-none'>
						Код из письма
					</FieldLabel>
					<Input
						// Поле появляется в ответ на нажатие, поэтому курсор сразу ставим в него
						autoFocus
						id='account-code'
						name='code'
						inputMode='numeric'
						autoComplete='one-time-code'
						placeholder='000000'
						required
						pattern='\s*(\d\s*){6}'
						onChange={event => {
							setError('')
							if (event.target.value.replace(/\D/g, '').length === 6) event.target.form?.requestSubmit()
						}}
						className='h-14 rounded-[var(--radius)] px-4 text-center font-heading text-2xl font-bold tracking-[0.3em] tabular-nums'
					/>
					<FieldError>Нужны шесть цифр</FieldError>
				</Field>
				{problem}
				<Button type='submit' disabled={busy} className={`mt-4 ${BUTTON}`}>
					Войти
					{icon}
				</Button>
				<div className='mt-3 flex flex-wrap justify-between gap-x-4 text-sm'>
					<button
						type='button'
						disabled={busy || wait > 0}
						onClick={requestCode}
						className={`py-2 disabled:text-muted-foreground ${wait > 0 ? 'tabular-nums' : LINK}`}
					>
						{wait > 0 ? `Новый код через ${wait} с` : 'Прислать новый код'}
					</button>
					<button
						type='button'
						onClick={() => {
							setStep('email')
							setError('')
						}}
						className={`py-2 ${LINK}`}
					>
						Другая почта
					</button>
				</div>
			</form>
		)
	}

	return (
		<form onSubmit={submit} className='mt-4'>
			<Field>
				<FieldLabel htmlFor='account-email' className='font-semibold group-has-[:required]/field:after:content-none'>
					Почта
				</FieldLabel>
				<Input
					id='account-email'
					name='email'
					type='email'
					autoComplete='email'
					placeholder='anna@mail.ru'
					required
					maxLength={254}
					value={email}
					onChange={event => {
						setEmail(event.target.value)
						setError('')
					}}
					className='h-12 rounded-[var(--radius)] px-4'
				/>
				<FieldError>Проверьте адрес почты</FieldError>
			</Field>
			<Field className='mt-4'>
				<div className='flex items-start gap-3'>
					<Checkbox id='account-agree' name='agree' required />
					<FieldLabel
						htmlFor='account-agree'
						className='block cursor-pointer leading-snug font-normal group-has-[:required]/field:after:content-none'
					>
						Даю{' '}
						<Link href='/consent/account' target='_blank' className={LINK}>
							согласие на обработку персональных данных
						</Link>{' '}
						по{' '}
						<Link href='/privacy' target='_blank' className={LINK}>
							политике конфиденциальности
						</Link>
					</FieldLabel>
				</div>
				<FieldError>Отметьте согласие</FieldError>
			</Field>
			{problem}
			<Button type='submit' disabled={busy} className={`mt-4 ${BUTTON}`}>
				Получить код
				{icon}
			</Button>
			<button type='submit' data-have-code disabled={busy} className={`mt-3 py-2 text-sm ${LINK}`}>
				Код уже есть
			</button>
		</form>
	)
}
