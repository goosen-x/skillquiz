'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, ArrowRight, Check, Clock, ListChecks, Loader2, RotateCcw } from 'lucide-react'
import { Button } from '@/components/gooseui/button'
import { Progress as QuizProgress } from '@/components/gooseui/progress'
import { CornerBadge } from '@/components/ui/corner-badge'
import { FigureView } from './FigureView'
import type { RunnerQuiz } from '@/lib/quiz/catalog'
import { CATEGORY_UI } from '@/lib/quiz/category-ui'
import { QUIZ_ICONS } from '@/lib/quiz/quiz-icons'
import { addResult, useHistory } from '@/lib/account/history'
import { decodeAnswers, encodeAnswers } from '@/lib/quiz/codec'
import { progressKey, readProgress, type Progress } from '@/lib/quiz/progress'
import { reachGoal } from '@/lib/analytics/goals'
import { questionsLabel, minutesLabel } from '@/lib/utils/pluralize'
import { cn } from '@/lib/utils'

type Phase = 'start' | 'question' | 'finishing'

/** Пауза перед автопереходом: успеть увидеть, что ответ выбран */
const ADVANCE_DELAY = 260

/** То же условие, что у варианта compact в globals.css */
const COMPACT = '(max-width: 639px), (max-height: 500px)'

export function QuizRunner({ quiz }: { quiz: RunnerQuiz }) {
	const router = useRouter()
	const total = quiz.questions.length
	const [phase, setPhase] = useState<Phase>('start')
	const [answers, setAnswers] = useState<Array<number | null>>(() => Array(total).fill(null))
	const [index, setIndex] = useState(0)
	const [direction, setDirection] = useState<'fwd' | 'back'>('fwd')
	const [resumed, setResumed] = useState(false)
	const [pending, setPending] = useState<number | null>(null)
	const { entries } = useHistory()
	const startedAt = useRef<number>(Date.now())
	const rootRef = useRef<HTMLDivElement>(null)
	const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

	// Восстановление: обновили страницу посреди теста — продолжаем с того же вопроса
	useEffect(() => {
		const restart = new URLSearchParams(window.location.search).get('restart') === '1'
		if (restart) {
			localStorage.removeItem(progressKey(quiz.slug))
			window.history.replaceState(null, '', window.location.pathname)
		}
		const saved = restart ? null : readProgress(quiz.slug, total)
		// Состояние из localStorage доступно только после монтирования
		if (saved) {
			setAnswers(saved.answers)
			setIndex(saved.index)
			startedAt.current = saved.startedAt
			setPhase('question')
			setResumed(true)
		}
	}, [quiz.slug, total])

	// Пока идёт тест, справочный текст под ним прячем (см. globals.css)
	useEffect(() => {
		if (phase === 'question') document.body.dataset.quizActive = '1'
		else delete document.body.dataset.quizActive
		return () => {
			delete document.body.dataset.quizActive
		}
	}, [phase])

	useEffect(() => () => {
		if (timer.current) clearTimeout(timer.current)
	}, [])

	const save = useCallback(
		(nextAnswers: Array<number | null>, nextIndex: number) => {
			try {
				const p: Progress = { v: 1, answers: nextAnswers, index: nextIndex, startedAt: startedAt.current }
				localStorage.setItem(progressKey(quiz.slug), JSON.stringify(p))
			} catch {
				// приватный режим Safari: работаем без сохранения
			}
		},
		[quiz.slug]
	)

	const scrollToTop = () => {
		const el = rootRef.current
		if (!el) return
		// На маленьком экране шапка на время вопросов не липнет, место под неё не нужно
		const compact = window.matchMedia(COMPACT).matches
		const offset = compact ? 8 : 72
		const top = el.getBoundingClientRect().top + window.scrollY - offset
		if (Math.abs(window.scrollY - top) > 8) window.scrollTo({ top, behavior: compact ? 'instant' : 'smooth' })
	}

	// Начали или продолжили тест: вопрос сразу встаёт к верху экрана
	useEffect(() => {
		if (phase !== 'question') return
		const frame = requestAnimationFrame(scrollToTop)
		return () => cancelAnimationFrame(frame)
	}, [phase])

	// Следующий вопрос начинается с начала, даже если к ответу пришлось листать.
	// На компьютере не трогаем прокрутку, пока верх карточки на экране
	useEffect(() => {
		if (phase !== 'question') return
		if (window.matchMedia(COMPACT).matches || (rootRef.current?.getBoundingClientRect().top ?? 0) < 0) scrollToTop()
	}, [index, phase])

	const start = () => {
		startedAt.current = Date.now()
		const empty = Array(total).fill(null)
		setAnswers(empty)
		setIndex(0)
		setDirection('fwd')
		setResumed(false)
		setPhase('question')
		save(empty, 0)
		reachGoal('test_start', { quiz: quiz.slug })
	}

	const finish = useCallback(
		(final: number[]) => {
			setPhase('finishing')
			const code = encodeAnswers(final)
			const durationSec = Math.round((Date.now() - startedAt.current) / 1000)
			// Анонимная статистика для сравнения. Автотесты (webdriver) не пишем
			if (!navigator.webdriver) {
				fetch('/api/results', {
					method: 'POST',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify({ quiz: quiz.slug, code, durationSec }),
					keepalive: true
				}).catch(() => undefined)
			}
			reachGoal('test_complete', { quiz: quiz.slug })
			try {
				localStorage.removeItem(progressKey(quiz.slug))
			} catch {
				// без сохранения
			}
			addResult(quiz.slug, code)
			router.push(`/tests/${quiz.slug}/result/${code}`)
		},
		[quiz.slug, router]
	)

	const choose = useCallback(
		(option: number) => {
			if (pending !== null || phase !== 'question') return
			const next = answers.slice()
			next[index] = option
			setAnswers(next)
			setPending(option)
			setResumed(false)
			const isLast = index === total - 1
			const nextIndex = isLast ? index : index + 1
			save(next, nextIndex)
			timer.current = setTimeout(() => {
				setPending(null)
				if (isLast) {
					const firstEmpty = next.findIndex(a => a === null)
					if (firstEmpty >= 0) {
						setDirection('back')
						setIndex(firstEmpty)
						return
					}
					finish(next as number[])
				} else {
					setDirection('fwd')
					setIndex(nextIndex)
				}
			}, ADVANCE_DELAY)
		},
		[answers, finish, index, pending, phase, save, total]
	)

	const back = useCallback(() => {
		if (pending !== null) return
		if (index === 0) {
			setPhase('start')
			return
		}
		setDirection('back')
		setIndex(index - 1)
		save(answers, index - 1)
	}, [answers, index, pending, save])

	const forward = () => {
		if (answers[index] === null) return
		if (index === total - 1) {
			if (answers.every(a => a !== null)) finish(answers as number[])
			return
		}
		setDirection('fwd')
		setIndex(index + 1)
		save(answers, index + 1)
	}

	// Клавиатура: цифры выбирают вариант, стрелка влево — назад
	useEffect(() => {
		if (phase !== 'question') return
		const onKey = (e: KeyboardEvent) => {
			if (e.metaKey || e.ctrlKey || e.altKey) return
			const n = Number(e.key)
			if (n >= 1 && n <= quiz.questions[index].options.length) choose(n - 1)
			if (e.key === 'ArrowLeft') back()
		}
		window.addEventListener('keydown', onKey)
		return () => window.removeEventListener('keydown', onKey)
	}, [back, choose, index, phase, quiz.questions])

	const answeredCount = answers.filter(a => a !== null).length

	if (phase === 'start') {
		const ui = CATEGORY_UI[quiz.category]
		// Вопросы могли измениться, старый код тогда уже не открыть
		const last = entries.find(e => e.quiz === quiz.slug && decodeAnswers(quiz, e.code))
		return (
			<div
				ref={rootRef}
				className='relative overflow-hidden rounded-3xl border bg-card p-6 sm:p-10 compact:flex compact:flex-col compact:p-5'
				data-testid='quiz-start'
			>
				<CornerBadge icon={QUIZ_ICONS[quiz.slug] ?? ui.icon} color={ui.color} />
				<p className='flex pr-14 flex-wrap items-center gap-x-3 gap-y-1 text-sm font-semibold tracking-wide text-ink uppercase'>
					<span>Тест</span>
					<span aria-hidden='true'>·</span>
					<span className='inline-flex items-center gap-1 normal-case'>
						<Clock className='h-4 w-4' aria-hidden='true' />
						{minutesLabel(quiz.minutes)}
					</span>
					<span aria-hidden='true'>·</span>
					<span className='inline-flex items-center gap-1 normal-case'>
						<ListChecks className='h-4 w-4' aria-hidden='true' />
						{questionsLabel(total)}
					</span>
				</p>
				<h1 className='mt-4 text-3xl leading-tight sm:text-4xl lg:text-5xl compact:mt-3 compact:text-[1.75rem] compact:leading-tight'>{quiz.title}</h1>
				<p className='mt-3 font-heading text-xl leading-snug text-muted-foreground sm:text-2xl compact:mt-2 compact:text-lg compact:leading-snug'>{quiz.question}</p>
				{/* На телефоне список ниже кнопки: начать можно без прокрутки */}
				<div className='mt-7 compact:order-1 compact:mt-6'>
					<p className='font-semibold'>После прохождения вы узнаете:</p>
					<ul className='mt-3 space-y-2.5'>
						{quiz.learn.map(item => (
							<li key={item} className='flex gap-3 leading-relaxed'>
								<Check className='mt-1 h-4 w-4 shrink-0 text-ink' aria-hidden='true' />
								<span>{item}</span>
							</li>
						))}
					</ul>
				</div>
				<div className='mt-8 flex flex-col gap-3 sm:flex-row sm:items-center compact:mt-5'>
					<Button size='lg' className='h-14 w-full border text-base font-semibold sm:w-auto sm:px-10 sm:has-[>svg]:px-10' onClick={start} data-testid='quiz-begin'>
						Начать тест
						<ArrowRight className='size-5' aria-hidden='true' />
					</Button>
					{last && (
						<Button asChild size='lg' variant='secondary' className='h-14 w-full border bg-primary/20 text-base font-semibold text-ink sm:w-auto'>
							<Link href={`/tests/${quiz.slug}/result/${last.code}`}>Мой прошлый результат</Link>
						</Button>
					)}
				</div>
				<p className='mt-4 text-xs text-muted-foreground'>Бесплатно и без регистрации. Прогресс сохраняется, тест можно продолжить позже</p>
			</div>
		)
	}

	if (phase === 'finishing') {
		return (
			<div
				ref={rootRef}
				className='flex min-h-[420px] flex-col items-center justify-center rounded-3xl border border-border bg-card p-10 text-center'
				role='status'
				data-testid='quiz-finishing'
			>
				<Loader2 className='h-10 w-10 animate-spin text-ink' aria-hidden='true' />
				<p className='mt-4 font-heading text-xl font-bold'>Считаем результат</p>
				<p className='mt-2 text-sm text-muted-foreground'>Пара секунд, и откроется подробный разбор</p>
			</div>
		)
	}

	const q = quiz.questions[index]
	const selected = pending ?? answers[index]
	const progress = Math.round((answeredCount / total) * 100)

	return (
		<div ref={rootRef} className='rounded-3xl border border-border bg-card p-5 shadow-sm [overflow-anchor:none] sm:p-8 compact:px-4 compact:pt-3 compact:pb-1 short:pt-2 short:pb-0 tiny:px-3 tiny:pt-2 tiny:pb-0' data-testid='quiz-question'>
			<div className='flex flex-wrap items-center justify-between gap-3 text-sm'>
				<span className='min-w-0 flex-1 truncate font-semibold text-muted-foreground compact:hidden'>{quiz.title}</span>
				<span className='shrink-0 font-semibold tabular-nums compact:order-1' data-testid='quiz-counter'>
					{index + 1} из {total}
				</span>
				<QuizProgress value={progress} aria-label='Прогресс теста' className='h-3.5 basis-full border bg-card compact:flex-1 compact:basis-0' />
			</div>

			{resumed && index > 0 && (
				<p className='mt-4 rounded-xl border bg-primary/25 px-3 py-2 text-sm text-ink compact:mt-2 compact:py-1 compact:text-xs'>
					Продолжаем<span className='compact:hidden'> с того места, где вы остановились</span>.{' '}
					<button type='button' className='cursor-pointer font-semibold underline underline-offset-2' onClick={start}>
						Начать заново
					</button>
				</p>
			)}

			<div key={index} className={cn('@container', direction === 'fwd' ? 'q-in-right' : 'q-in-left')}>
				<h2 className='mt-6 text-xl leading-snug sm:text-2xl compact:mt-3 compact:text-lg compact:leading-tight short:mt-1.5 short:text-base short:leading-tight tiny:mt-2 tiny:text-base tiny:leading-tight' data-testid='quiz-question-text'>
					{q.text}
				</h2>
				{/* Задание с рисунками: на широком экране ответы справа, чтобы всё было видно без прокрутки */}
				<div className={cn(q.optionFigures && '@2xl:mt-3 @2xl:flex @2xl:items-center @2xl:justify-center @2xl:gap-6 @3xl:gap-10 short:mt-1 short:flex short:items-center short:justify-center short:gap-6')}>
					{q.figure && (
						<FigureView
							figure={q.figure}
							label={q.figure.type === 'matrix' ? 'Таблица 3 на 3, последняя клетка пустая' : 'Фигура-образец'}
							className={cn(
								'mx-auto mt-5 block shrink-0 rounded-2xl bg-white @2xl:mx-0 compact:mt-2.5 short:mx-0',
								q.figure.type === 'matrix' ? 'w-full max-w-80 p-1 compact:max-w-[min(15rem,33svh)] short:max-w-[55svh]' : 'w-52 border compact:w-[min(10rem,26svh)] short:w-[45svh]'
							)}
						/>
					)}
					<div
						className={q.optionFigures ? 'mx-auto mt-6 grid w-full max-w-md grid-cols-3 gap-3 @2xl:mx-0 @2xl:mt-5 compact:mt-2.5 compact:gap-2 short:mx-0' : 'mt-6 flex flex-col gap-3 compact:mt-2.5 compact:gap-1.5 short:grid short:grid-cols-2 tiny:mt-2 tiny:gap-1'}
						role='radiogroup'
						aria-label='Варианты ответа'
					>
						{q.options.map((option, i) => {
							const isSelected = selected === i
							return (
								<button
									key={option}
									type='button'
									role='radio'
									aria-checked={isSelected}
									onClick={() => choose(i)}
									data-testid='quiz-option'
									className={cn(
										'group control-hover relative flex min-h-14 w-full cursor-pointer items-center rounded-[var(--radius)] border-2 text-left text-base leading-snug',
										q.optionFigures ? 'flex-col gap-2 p-3 compact:p-1' : 'gap-3 px-4 py-3 sm:px-5 compact:min-h-11 compact:px-3 compact:py-1.5 compact:text-[0.9375rem] compact:leading-tight short:py-1 short:text-sm short:leading-tight tiny:py-1 tiny:text-sm tiny:leading-tight',
										isSelected
											? 'border-border bg-primary/25 font-medium'
											: 'border-border'
									)}
								>
									<span
										aria-hidden='true'
										className={cn(
											'flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 text-xs font-bold transition-colors',
											// Цифры нужны для клавиатуры. На телефоне вместо них галочка в углу: ответам больше места
											isSelected ? 'compact:absolute compact:top-1 compact:right-1 compact:h-6 compact:w-6' : 'compact:hidden',
											isSelected
												? 'border-border bg-primary text-primary-foreground'
												: 'border-border text-muted-foreground'
										)}
									>
										{isSelected ? <Check className='h-4 w-4' /> : i + 1}
									</span>
									{q.optionFigures ? (
										<FigureView
											figure={q.optionFigures[i]}
											label={option}
											className={cn(
												'-order-1 w-full rounded-lg bg-white',
												// Матрица: ответ того же размера, что и её клетка
												q.figure?.type === 'matrix' ? 'max-w-24 compact:max-w-[min(4.5rem,10svh)] short:max-w-[17svh]' : 'max-w-28 compact:max-w-[min(7rem,13svh)] short:max-w-[22svh]'
											)}
										/>
									) : (
										<span className='min-w-0 flex-1 break-words'>{option}</span>
									)}
								</button>
							)
						})}
					</div>
				</div>
			</div>

			<div className='mt-6 flex items-center justify-between gap-3 compact:mt-1 short:mt-0 tiny:mt-0'>
				<Button variant='ghost' onClick={back} className='h-11 px-3 font-semibold text-ink' data-testid='quiz-back'>
					<ArrowLeft className='mr-1.5 h-4 w-4' aria-hidden='true' />
					Назад
				</Button>
				{answers[index] !== null && pending === null ? (
					<Button onClick={forward} className='h-11 border font-semibold' data-testid='quiz-forward'>
						{index === total - 1 ? 'К результату' : 'Дальше'}
						<ArrowRight className='ml-1.5 h-4 w-4' aria-hidden='true' />
					</Button>
				) : (
					<button
						type='button'
						onClick={start}
						className='inline-flex cursor-pointer items-center gap-1.5 text-sm text-ink hover:underline'
					>
						<RotateCcw className='h-3.5 w-3.5' aria-hidden='true' />
						Сначала
					</button>
				)}
			</div>
		</div>
	)
}
