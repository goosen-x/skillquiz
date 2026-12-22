import Link from 'next/link'
import type { QuizCard } from '@/lib/quiz/catalog'
import { CATEGORY_UI } from '@/lib/quiz/category-ui'
import { QUIZ_ICONS } from '@/lib/quiz/quiz-icons'

/** Тесты из статьи в сайдбаре блога */
export function PostTestsCard({ tests }: { tests: QuizCard[] }) {
	return (
		<section aria-labelledby='side-tests' className='rounded-3xl border bg-card p-4'>
			<h2 id='side-tests' className='px-1 text-lg'>
				Тесты из статьи
			</h2>
			<ul className='mt-3 space-y-1'>
				{tests.map(t => {
					const ui = CATEGORY_UI[t.category]
					const Icon = QUIZ_ICONS[t.slug] ?? ui.icon
					return (
						<li key={t.slug}>
							<Link
								href={`/tests/${t.slug}`}
								prefetch={false}
								className='flex items-center gap-3 rounded-xl p-1.5 text-sm leading-snug font-medium transition-colors hover:bg-muted'
							>
								<span
									aria-hidden='true'
									style={{ backgroundColor: ui.color }}
									className='grid h-10 w-10 shrink-0 place-items-center rounded-xl border text-neutral-950 dark:border-transparent'
								>
									<Icon className='h-5 w-5' />
								</span>
								{t.title}
							</Link>
						</li>
					)
				})}
			</ul>
		</section>
	)
}
