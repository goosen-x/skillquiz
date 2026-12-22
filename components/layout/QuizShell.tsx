import { ViewTransition, type ReactNode } from 'react'
import { AdSection } from '@/components/ads'
import type { CategoryId } from '@/lib/quiz/categories'
import { ADS_MODE } from '@/lib/site'
import { cn } from '@/lib/utils'
import { QuizNavSidebar } from './QuizNavSidebar'

interface Props {
	category: CategoryId
	slug: string
	children: ReactNode
}

const STICKY = 'sticky top-[calc(var(--chrome-h,4rem)+1rem)]'

/**
 * Колонки страницы теста и результата: от xl слева разделы с тестами, от lg справа
 * реклама (если включена). Каркас один на старт, вопросы и результат, чтобы меню
 * не пропадало по дороге. В разметке содержимое идёт первым, колонки расставляет order.
 */
export function QuizShell({ category, slug, children }: Props) {
	return (
		<div
			className={cn(
				'container flex gap-6 xl:gap-8',
				ADS_MODE !== 'off' && 'xl:max-w-[90rem]'
			)}
		>
			<div className='min-w-0 flex-1 xl:order-2'>{children}</div>
			<aside className='hidden w-64 shrink-0 xl:order-1 xl:block' data-no-print>
				<ViewTransition name='quiz-nav' share='still' default='none'>
					<div
						className={`${STICKY} max-h-[calc(100dvh-var(--chrome-h,4rem)-2rem)] overflow-y-auto overscroll-contain rounded-3xl [scrollbar-width:thin]`}
					>
						<QuizNavSidebar category={category} slug={slug} />
					</div>
				</ViewTransition>
			</aside>
			{ADS_MODE !== 'off' && (
				<aside
					aria-label='Реклама'
					className='hidden w-[300px] shrink-0 lg:block xl:order-3'
					data-no-print
				>
					<div className={STICKY}>
						<AdSection place='sidebar' />
					</div>
				</aside>
			)}
		</div>
	)
}
