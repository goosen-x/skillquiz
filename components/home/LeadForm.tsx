'use client'

import Link from 'next/link'
import { useState, type FormEvent } from 'react'
import { ArrowRight, Check, Loader2 } from 'lucide-react'
import { Button } from '@/components/gooseui/button'
import { Input } from '@/components/gooseui/input'
import { reachGoal } from '@/lib/analytics/goals'
import { getAttribution } from '@/lib/leads/attribution'

const FIELD =
	'rounded-[var(--radius)] border border-neutral-950 bg-white text-base text-neutral-950 shadow-none placeholder:text-neutral-500 dark:bg-white'
const LINK = 'underline underline-offset-2'

export function LeadForm() {
	const [state, setState] = useState<'idle' | 'sending' | 'sent'>('idle')
	const [error, setError] = useState('')

	async function submit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault()
		const data = new FormData(event.currentTarget)
		const phone = String(data.get('phone'))
		if (phone.replace(/\D/g, '').length < 10) {
			setError('Проверьте телефон: не хватает цифр')
			return
		}
		setState('sending')
		setError('')
		try {
			const response = await fetch('/api/lead', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					name: data.get('name'),
					phone,
					message: data.get('message'),
					company: data.get('company'),
					agree: data.get('agree') === 'on',
					attribution: getAttribution()
				})
			})
			if (!response.ok) {
				const body = await response.json().catch(() => null)
				throw new Error(body?.error)
			}
			setState('sent')
			reachGoal('lead')
		} catch (e) {
			setState('idle')
			const text = e instanceof Error && e.message
			setError(text && /[а-я]/i.test(text) ? text : 'Нет связи. Попробуйте ещё раз или напишите в Telegram @gooselabs')
		}
	}

	if (state === 'sent') {
		return (
			<div role='status' className='flex flex-1 flex-col items-center justify-center py-10 text-center'>
				<span className='grid size-14 place-items-center rounded-2xl border border-neutral-950 bg-[#9CE6C3]'>
					<Check className='size-7' aria-hidden='true' />
				</span>
				<p className='mt-5 font-heading text-2xl font-bold'>Заявка отправлена</p>
				<p className='mt-2 max-w-xs leading-relaxed'>Свяжемся с вами по телефону, который вы оставили</p>
			</div>
		)
	}

	return (
		<form onSubmit={submit} className='grid gap-4'>
			<div className='grid gap-4 sm:grid-cols-2'>
				<label className='grid gap-1.5 text-sm font-semibold'>
					Имя
					<Input name='name' autoComplete='name' required maxLength={100} className={`h-12 px-4 font-normal ${FIELD}`} />
				</label>
				<label className='grid gap-1.5 text-sm font-semibold'>
					Телефон
					<Input
						name='phone'
						type='tel'
						autoComplete='tel'
						inputMode='tel'
						required
						maxLength={30}
						pattern='[0-9\s+\(\)\-]+'
						title='Цифры, пробелы, +, скобки и дефис'
						placeholder='+7'
						className={`h-12 px-4 font-normal ${FIELD}`}
					/>
				</label>
			</div>
			<label className='grid gap-1.5 text-sm font-semibold'>
				<span>
					Какой тест нужен <span className='font-normal text-neutral-600'>(необязательно)</span>
				</span>
				<textarea
					name='message'
					rows={3}
					maxLength={3000}
					placeholder='Например, квиз на сайт клиники, 7 вопросов'
					className={`field-sizing-content min-h-24 w-full resize-none px-4 py-3 font-normal outline-none focus-visible:ring-[0.3125rem] focus-visible:ring-ring/30 ${FIELD}`}
				/>
			</label>
			<input name='company' tabIndex={-1} autoComplete='off' aria-hidden='true' className='hidden' />
			<label className='flex cursor-pointer items-start gap-3 text-sm leading-snug'>
				<span className='relative size-6 shrink-0'>
					<input
						name='agree'
						type='checkbox'
						required
						className='peer block size-6 cursor-pointer appearance-none rounded-[0.375rem] border border-neutral-950 bg-white checked:bg-neutral-950 focus-visible:ring-[0.3125rem] focus-visible:ring-ring/30 focus-visible:outline-none'
					/>
					<Check
						className='pointer-events-none absolute inset-1 size-4 text-white opacity-0 peer-checked:opacity-100'
						strokeWidth={3}
						aria-hidden='true'
					/>
				</span>
				<span>
					Даю{' '}
					<Link href='/consent' target='_blank' className={LINK}>
						согласие на обработку персональных данных
					</Link>{' '}
					по{' '}
					<Link href='/privacy' target='_blank' className={LINK}>
						политике конфиденциальности
					</Link>
				</span>
			</label>
			{error && (
				<p role='alert' className='text-sm font-semibold text-[#c01818]'>
					{error}
				</p>
			)}
			<Button
				type='submit'
				disabled={state === 'sending'}
				className='h-13 border-neutral-950 bg-neutral-950 text-base font-semibold text-white shadow-none'
			>
				Оставить заявку
				{state === 'sending' ? (
					<Loader2 className='size-5 animate-spin' aria-hidden='true' />
				) : (
					<ArrowRight className='size-5' aria-hidden='true' />
				)}
			</Button>
		</form>
	)
}
