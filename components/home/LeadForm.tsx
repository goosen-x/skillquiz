'use client'

import Link from 'next/link'
import { useState, type FormEvent } from 'react'
import { ArrowRight, Check, Loader2 } from 'lucide-react'
import { Button } from '@/components/gooseui/button'
import { Checkbox } from '@/components/gooseui/checkbox'
import { Field, FieldError, FieldLabel } from '@/components/gooseui/field'
import { Form } from '@/components/gooseui/form'
import { Input } from '@/components/gooseui/input'
import { PhoneInput } from '@/components/gooseui/phone-input'
import { Textarea } from '@/components/gooseui/textarea'
import { reachGoal } from '@/lib/analytics/goals'
import { getAttribution } from '@/lib/leads/attribution'
import styles from './LeadForm.module.css'

const FIELD = 'rounded-[var(--radius)] bg-white shadow-none dark:bg-white'
const PHONE_LABELS = {
	country: 'Страна',
	search: 'Найти страну',
	empty: 'Такой страны нет в списке',
	incomplete: 'Не хватает цифр в номере',
	required: 'Укажите телефон'
}
const LINK = 'underline underline-offset-2'

export function LeadForm() {
	const [state, setState] = useState<'idle' | 'sending' | 'sent'>('idle')
	const [error, setError] = useState('')
	const [phone, setPhone] = useState('')

	async function submit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault()
		const data = new FormData(event.currentTarget)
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
		<Form
			onSubmit={submit}
			onChange={() => setError('')}
			// Ошибки показывают сами поля, подсказка браузера закрыла бы их
			onInvalidCapture={event => {
				event.preventDefault()
				const first = event.currentTarget.querySelector<HTMLElement>(':invalid')
				if (first === event.target) first.focus()
			}}
			// ym-hide-content: иначе Метрика забирает хеш телефона, как только человек ушёл с поля
			className='ym-hide-content on-white gap-0'
		>
			<div className='grid items-start gap-x-4 md:grid-cols-2 lg:grid-cols-1 min-[85rem]:grid-cols-2'>
				<Field className='gap-0'>
					<FieldLabel htmlFor='lead-name' className='mb-2 font-semibold'>
						Имя
					</FieldLabel>
					<Input
						id='lead-name'
						name='name'
						autoComplete='name'
						placeholder='Анна'
						required
						maxLength={100}
						pattern='.*\S.*'
						title='Как к вам обращаться'
						aria-describedby='lead-name-error'
						className={`h-12 px-4 ${FIELD}`}
					/>
					<div className={styles.slot}>
						<FieldError id='lead-name-error'>Напишите, как к вам обращаться</FieldError>
					</div>
				</Field>
				<Field>
					<FieldLabel htmlFor='lead-phone' className='font-semibold'>
						Телефон
					</FieldLabel>
					<PhoneInput
						id='lead-phone'
						// Без name: с ним номер лежит ещё и в скрытом поле, а его Вебвизор записывает целиком
						onValueChange={setPhone}
						required
						defaultCountry='RU'
						locale='ru'
						labels={PHONE_LABELS}
						inputClassName={`h-12 pr-2 ${FIELD}`}
						errorClassName={styles.slot}
					/>
				</Field>
			</div>
			<Field className='mt-2'>
				<FieldLabel htmlFor='lead-message' className='font-semibold'>
					Какой тест нужен
				</FieldLabel>
				<Textarea
					id='lead-message'
					name='message'
					rows={3}
					maxLength={3000}
					placeholder='Квиз на сайт клиники, 7 вопросов'
					className={`min-h-24 resize-none px-4 py-3 ${FIELD}`}
				/>
			</Field>
			<input name='company' tabIndex={-1} autoComplete='off' aria-hidden='true' className='hidden' />
			<Field className='mt-4 gap-0'>
				<div className='flex items-start gap-3'>
					<Checkbox
						id='lead-agree'
						name='agree'
						required
						aria-describedby='lead-agree-error'
						className='[--checkbox-checked:var(--color-foreground)] has-[:user-invalid]:[--checkbox-unchecked:var(--color-destructive)]'
					/>
					<FieldLabel
						htmlFor='lead-agree'
						className='block cursor-pointer leading-snug font-normal group-has-[:required]/field:after:ml-0'
					>
						Даю{' '}
						<Link href='/consent' target='_blank' className={LINK}>
							согласие на обработку персональных данных
						</Link>{' '}
						по{' '}
						<Link href='/privacy' target='_blank' className={LINK}>
							политике конфиденциальности
						</Link>
					</FieldLabel>
				</div>
				<div className={styles.slot}>
					<FieldError id='lead-agree-error'>Отметьте согласие</FieldError>
					{error && (
						<p role='alert' className='text-sm font-medium text-destructive'>
							{error}
						</p>
					)}
				</div>
			</Field>
			<Button
				type='submit'
				disabled={state === 'sending'}
				className='mt-1 h-13 border-neutral-950 bg-neutral-950 text-base font-semibold text-white shadow-none'
			>
				Оставить заявку
				{state === 'sending' ? (
					<Loader2 className='size-5 animate-spin' aria-hidden='true' />
				) : (
					<ArrowRight className='size-5' aria-hidden='true' />
				)}
			</Button>
		</Form>
	)
}
