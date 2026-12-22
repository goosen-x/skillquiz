import { ViewTransition } from 'react'
import { CategoryHighlight } from './CategoryHighlight'
import { CategoryBackdrop, CategoryImage } from './CategoryArt'
import Link from 'next/link'
import { getAllQuizzes, getCategoriesWithCounts } from '@/lib/quiz/catalog'
import type { CategoryId } from '@/lib/quiz/categories'
import { BRAND_YELLOW, CATEGORY_UI } from '@/lib/quiz/category-ui'
import { Button } from '@/components/gooseui/button'
import { HeroPattern } from '@/components/global/HeroPattern'
import { cn } from '@/lib/utils'

interface Props {
	heading: string
	description: string
	/** Не задан: общий каталог */
	category?: CategoryId
}

/** Шапка каталога. Разделы здесь ссылки, а не фильтр: у каждого своя страница для поиска */
export function CategoryHero({ heading, description, category }: Props) {
	const ui = category ? CATEGORY_UI[category] : null
	const figure = ui ? `/images/figures/${ui.figure}` : '/images/spiral'
	const chips = [
		{
			href: '/tests',
			title: 'Все',
			count: getAllQuizzes().length,
			active: !category
		},
		...getCategoriesWithCounts().map(c => ({
			href: `/tests/category/${c.id}`,
			title: c.short,
			count: c.count,
			active: c.id === category
		}))
	]
	return (
		<section
			data-catalog-hero
			style={{ '--cat': ui?.color ?? BRAND_YELLOW } as React.CSSProperties}
			className='relative isolate overflow-hidden rounded-3xl border px-5 py-8 text-neutral-950 sm:px-10 sm:py-14 dark:bg-card dark:text-foreground'
		>
			<CategoryBackdrop color={ui?.color ?? BRAND_YELLOW} />
			<HeroPattern category={category} />
			<div className='max-w-2xl lg:max-w-[62%]'>
				<div className='flex min-h-[clamp(3.5rem,25vw_-_1.5rem,9rem)] items-center justify-between gap-2 lg:min-h-0'>
					<ViewTransition name='catalog-title' enter='none' exit='none'>
						<h1 className='flex min-h-[3lh] flex-1 items-center text-[clamp(1.125rem,8vw_-_0.5rem,1.875rem)] leading-tight text-balance sm:text-4xl md:min-h-[2lh] lg:text-[2.5rem] xl:text-5xl'>
							{heading}
						</h1>
					</ViewTransition>
					<ViewTransition name='catalog-figure' enter='none' exit='none'>
						<picture
							aria-hidden='true'
							className={cn(
								'pointer-events-none w-[clamp(3.5rem,25vw_-_1.5rem,9rem)] shrink-0 lg:absolute lg:right-0 lg:w-[32%] lg:max-w-none',
								ui
									? 'lg:top-1/2 lg:-translate-y-1/2'
									: '-mt-8 self-start sm:-mt-14 lg:top-0 lg:mt-0 lg:h-full'
							)}
						>
							<source
								media='(prefers-reduced-motion: reduce)'
								srcSet={`${figure}-still.webp`}
							/>
							<source
								media='(max-width: 63.999rem)'
								srcSet={`${figure}-${ui ? 180 : 216}.webp`}
							/>
							<CategoryImage key={figure} figure={figure} spiral={!ui} />
						</picture>
					</ViewTransition>
				</div>
				<ViewTransition name='catalog-description' enter='none' exit='none'>
					<p className='mt-4 min-h-[6lh] text-base leading-relaxed min-[24.375rem]:min-h-[5lh] min-[28rem]:min-h-[4lh] min-[34rem]:min-h-[3lh] sm:min-h-[4lh] sm:text-lg md:min-h-[3lh] dark:text-muted-foreground'>
						{description}
					</p>
				</ViewTransition>
				<nav aria-label='Разделы тестов' className='mt-7'>
					<ul className='catalog-categories relative grid grid-cols-2 gap-2 min-[28rem]:grid-cols-3 min-[34rem]:grid-cols-4'>
						{chips.map(c => (
							<li key={c.href}>
								<Button
									asChild
									variant='outline'
									className={cn(
										'h-auto w-full gap-1.5 rounded-full border border-neutral-950 px-1 py-1.5 text-sm font-medium transition-none hover:scale-100 active:scale-100',
										c.active
											? 'bg-neutral-950 text-white hover:bg-neutral-950 hover:text-white dark:border-(--cat) dark:bg-(--cat) dark:text-neutral-950 dark:hover:bg-(--cat)'
											: 'bg-white hover:bg-neutral-200 hover:text-neutral-950 dark:hover:text-foreground dark:border-transparent dark:bg-foreground/10 dark:hover:bg-foreground/20'
									)}
								>
									<Link
										href={c.href}
										scroll={false}
										aria-current={c.active ? 'page' : undefined}
									>
										{c.title}
										<span className='opacity-70'>{c.count}</span>
									</Link>
								</Button>
							</li>
						))}
						<CategoryHighlight value={category ?? 'all'}>
							{chips.map(c => (
								<span
									key={c.href}
									className='flex items-center justify-center gap-1.5 border border-transparent px-1 py-1.5 text-sm font-medium whitespace-nowrap'
								>
									{c.title}
									<span className='opacity-70'>{c.count}</span>
								</span>
							))}
						</CategoryHighlight>
					</ul>
				</nav>
			</div>
		</section>
	)
}
