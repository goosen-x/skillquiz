import Link from 'next/link'
import {
	SidebarGroup,
	SidebarGroupContent,
	SidebarGroupLabel
} from '@/components/gooseui/sidebar-group'
import styles from './QuizNavSidebar.module.css'
import { getCardsByCategory, getCategoriesWithCounts } from '@/lib/quiz/catalog'
import type { CategoryId } from '@/lib/quiz/categories'
import { CATEGORY_UI } from '@/lib/quiz/category-ui'
import { cn } from '@/lib/utils'

/** Левый сайдбар страницы теста: все разделы, раскрыт текущий. Без скриптов, на <details> */
export function QuizNavSidebar({
	category,
	slug
}: {
	category: CategoryId
	slug: string
}) {
	return (
		<nav
			aria-label='Все тесты по разделам'
			className='px-1'
		>
			<Link
				href='/tests'
				className='block px-2 pt-1 pb-2 font-heading font-semibold hover:underline'
			>
				Все тесты
			</Link>
			<ul className='space-y-1'>
				{getCategoriesWithCounts().map(c => {
					const { icon: Icon, color } = CATEGORY_UI[c.id]
					return (
						<li key={c.id}>
							<SidebarGroup
								defaultOpen={c.id === category}
								className={cn(styles.group, 'block p-0')}
							>
								<SidebarGroupLabel className='h-auto gap-2.5 rounded-xl py-1.5 text-sm text-foreground transition-colors hover:bg-muted focus-visible:ring-ring [&::-webkit-details-marker]:hidden'>
									<span className='flex items-center gap-2.5'>
										<span
											aria-hidden='true'
											style={{ backgroundColor: color }}
											className='grid h-7 w-7 shrink-0 place-items-center rounded-lg border border-neutral-950 text-neutral-950'
										>
											<Icon className='h-4 w-4' />
										</span>
										<span className='min-w-0 flex-1 truncate'>{c.short}</span>
										<span className='text-xs text-muted-foreground'>
											{c.count}
										</span>
									</span>
								</SidebarGroupLabel>
								<SidebarGroupContent className='flow-root'>
									<ul className='mt-1 ml-5 border-l pl-2'>
										{getCardsByCategory(c.id).map(q => (
											<li key={q.slug}>
												<Link
													href={`/tests/${q.slug}`}
													prefetch={false}
													aria-current={q.slug === slug ? 'page' : undefined}
													style={
														q.slug === slug
															? { backgroundColor: color }
															: undefined
													}
													className={cn(
														'block rounded-lg px-2.5 py-1.5 text-sm leading-snug transition-colors',
														q.slug === slug
															? 'font-medium text-neutral-950'
															: 'text-muted-foreground hover:bg-muted hover:text-foreground'
													)}
												>
													{menuTitle(q.slug, q.title)}
												</Link>
											</li>
										))}
									</ul>
								</SidebarGroupContent>
							</SidebarGroup>
						</li>
					)
				})}
			</ul>
		</nav>
	)
}

/** Названия, которые без слова «тест» остались бы в винительном падеже или слишком длинными */
const MENU_TITLES: Record<string, string> = {
	'personality-type': 'Тип личности',
	'introvert-extrovert': 'Интроверт или экстраверт',
	'emotional-stability': 'Эмоциональная устойчивость',
	'self-esteem': 'Самооценка',
	'seven-deadly-sins': '7 смертных грехов',
	'conflict-style': 'Поведение в конфликте',
	'career-orientation': 'Профориентация',
	'work-motivation': 'Мотивация к работе',
	'cognitive-biases': 'Когнитивные искажения',
	procrastination: 'Прокрастинация',
	chronotype: 'Хронотип',
	'dopamine-detox': 'Дофаминовый детокс',
	'digital-habits': 'Цифровые привычки',
	'financial-literacy': 'Финансовая грамотность',
	'financial-cushion': 'Финансовая подушка'
}

/** «Тест на уровень стресса» → «Уровень стресса»: слово «тест» в списке тестов лишнее */
function menuTitle(slug: string, title: string): string {
	const t = title.replace(/^Тест на /, '')
	return MENU_TITLES[slug] ?? t.charAt(0).toUpperCase() + t.slice(1)
}
