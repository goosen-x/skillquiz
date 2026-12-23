import Image from 'next/image'
import Link from 'next/link'
import { ArrowRight, Clock } from 'lucide-react'
import type { QuizCard as Card } from '@/lib/quiz/catalog'
import { CATEGORY_UI } from '@/lib/quiz/category-ui'
import { QUIZ_ICONS } from '@/lib/quiz/quiz-icons'
import { questionsLabel } from '@/lib/utils/pluralize'
import { formatDescription } from '@/lib/utils'

/** Один главный тест крупно и короткий список остальных */
export function PopularQuizzes({ cards }: { cards: Card[] }) {
	const [main, ...rest] = cards
	if (!main) return null
	const ui = CATEGORY_UI[main.category]
	return (
		<div className='grid gap-5 lg:grid-cols-2'>
			<Link
				href={`/tests/${main.slug}`}
				prefetch={false}
				style={{ backgroundColor: ui.color }}
				className='control-hover group relative flex min-h-[36rem] flex-col justify-end overflow-hidden rounded-3xl border border-neutral-950 p-6 text-neutral-950 sm:p-9'
			>
				{/* Цепь пересекает карточку по диагонали. AVIF с анимацией, остальным браузерам кадр */}
				<picture
					aria-hidden='true'
					className='pointer-events-none absolute top-[23%] left-1/2 w-[132%] -translate-1/2 rotate-[26deg]'
				>
					<source media='(prefers-reduced-motion: reduce)' srcSet='/images/figures/chain-long-still.webp' />
					<source type='image/avif' srcSet='/images/figures/chain-long.avif' />
					<Image
						src='/images/figures/chain-long-still.webp'
						alt=''
						width={1200}
						height={408}
						unoptimized
						className='h-auto w-full max-w-none'
					/>
				</picture>
				<span className='relative max-w-md font-heading text-2xl leading-tight font-bold text-balance sm:text-3xl'>
					{main.title}
				</span>
				<span className='relative mt-3 line-clamp-2 max-w-md leading-relaxed'>
					{formatDescription(main.summary)}
				</span>
				<span className='relative mt-6 flex flex-wrap items-center gap-x-5 gap-y-3'>
					<span className='inline-flex items-center gap-2 rounded-[var(--radius)] bg-neutral-950 px-5 py-2.5 font-semibold text-white'>
						Пройти тест
						<ArrowRight className='size-4' aria-hidden='true' />
					</span>
					<span className='inline-flex items-center gap-1.5 text-sm'>
						<Clock className='size-4' aria-hidden='true' />
						{main.minutes} мин, {questionsLabel(main.questions)}
					</span>
				</span>
			</Link>

			<ul className='flex flex-col overflow-hidden rounded-3xl border bg-card'>
				{rest.map(q => {
					const { icon, color } = CATEGORY_UI[q.category]
					const Icon = QUIZ_ICONS[q.slug] ?? icon
					return (
						<li key={q.slug} className='flex-1 not-last:border-b'>
							<Link
								href={`/tests/${q.slug}`}
								prefetch={false}
								className='control-hover flex h-full items-center gap-4 px-4 py-4 -outline-offset-4 sm:px-6'
							>
								<span
									className='grid size-12 shrink-0 place-items-center rounded-2xl border border-neutral-950 text-neutral-950'
									style={{ backgroundColor: color }}
								>
									<Icon className='size-6' aria-hidden='true' />
								</span>
								<span className='min-w-0'>
									<span className='block font-heading text-lg leading-snug font-semibold'>
										{q.title}
									</span>
									<span className='mt-1 block text-sm text-muted-foreground'>
										{q.minutes} мин, {questionsLabel(q.questions)}
									</span>
								</span>
								<ArrowRight className='ml-auto size-5 shrink-0' aria-hidden='true' />
							</Link>
						</li>
					)
				})}
			</ul>
		</div>
	)
}
