import Link from 'next/link'
import { ArrowRight, Clock, ListChecks } from 'lucide-react'
import type { QuizCard as Card } from '@/lib/quiz/catalog'
import { CATEGORY_UI } from '@/lib/quiz/category-ui'
import { QUIZ_ICONS } from '@/lib/quiz/quiz-icons'
import { CardPattern } from '@/components/ui/card-pattern'
import { CornerBadge } from '@/components/ui/corner-badge'
import { questionsLabel } from '@/lib/utils/pluralize'
import { cn } from '@/lib/utils'

interface Props {
	quiz: Card
	className?: string
	/** row: строка для вида «списком» */
	layout?: 'tile' | 'row'
}

export function QuizCard({ quiz, className, layout = 'tile' }: Props) {
	const ui = CATEGORY_UI[quiz.category]
	const row = layout === 'row'
	return (
		<Link
			href={`/tests/${quiz.slug}`}
			prefetch={false}
			className={cn(
				'group relative flex h-full flex-col overflow-hidden rounded-3xl border bg-card px-6 transition-[transform,box-shadow] duration-200 hover:-translate-y-1 hover:shadow-[0_6px_0_hsl(var(--border))]',
				row ? 'py-5' : 'py-7',
				className
			)}
		>
			<span className='pointer-events-none absolute inset-0 overflow-hidden'>
				<span className='absolute inset-0 text-foreground opacity-[0.03] transition-opacity duration-500 group-hover:opacity-[0.06]'>
					<CardPattern variant={ui.pattern} uid={quiz.slug} />
				</span>
			</span>
			<CornerBadge icon={QUIZ_ICONS[quiz.slug] ?? ui.icon} small={row} color={ui.color} />

			<span className='relative flex flex-1 flex-col'>
				<span className='block pr-14 font-heading text-lg leading-snug font-bold tracking-tight text-balance text-foreground'>
					{quiz.title}
				</span>
				<span
					className={cn(
						'mt-2 text-sm leading-relaxed text-muted-foreground',
						row ? 'line-clamp-2 sm:pr-14' : 'line-clamp-3'
					)}
				>
					{quiz.summary}
				</span>
				<span className='mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 pt-3 text-xs text-muted-foreground'>
					<span className='inline-flex items-center gap-1'>
						<Clock className='h-3.5 w-3.5' aria-hidden='true' />
						{quiz.minutes} мин
					</span>
					<span className='inline-flex items-center gap-1'>
						<ListChecks className='h-3.5 w-3.5' aria-hidden='true' />
						{questionsLabel(quiz.questions)}
					</span>
				</span>
				{!row && (
					<span className='mt-5 inline-flex w-fit items-center gap-1.5 rounded-lg border bg-card px-4 py-2 text-sm font-medium transition-colors group-hover:bg-primary group-hover:text-primary-foreground dark:border-transparent dark:bg-foreground/10 dark:text-foreground dark:group-hover:bg-primary dark:group-hover:text-primary-foreground'>
						Пройти тест
						<ArrowRight className='h-4 w-4 transition-transform group-hover:translate-x-0.5' aria-hidden='true' />
					</span>
				)}
			</span>
		</Link>
	)
}
