import Link from 'next/link'
import { getAllQuizzes, getCategoriesWithCounts } from '@/lib/quiz/catalog'
import type { CategoryId } from '@/lib/quiz/categories'
import { BRAND_YELLOW, CATEGORY_UI } from '@/lib/quiz/category-ui'
import { Spiral } from '@/components/global/Spiral'
import { CardPattern } from '@/components/ui/card-pattern'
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
	const Icon = ui?.icon
	const chips = [
		{ href: '/tests', title: 'Все', count: getAllQuizzes().length, active: !category },
		...getCategoriesWithCounts().map(c => ({
			href: `/tests/category/${c.id}`,
			title: c.short,
			count: c.count,
			active: c.id === category
		}))
	]
	return (
		<section
			style={{ '--cat': ui?.color ?? BRAND_YELLOW } as React.CSSProperties}
			className='relative isolate overflow-hidden rounded-3xl border bg-(--cat) px-5 py-8 text-neutral-950 sm:px-10 sm:py-14 dark:bg-card dark:text-foreground'
		>
			<div aria-hidden='true' className='absolute inset-y-0 right-0 -z-20 hidden w-[32%] bg-(--cat) dark:lg:block' />
			<div aria-hidden='true' className='pointer-events-none absolute inset-0 -z-10 hidden text-neutral-950 opacity-[0.12] [mask-image:linear-gradient(to_left,black_18%,transparent_31%)] lg:block dark:[mask-image:none] [&_svg]:w-[calc(32%+2.5rem)]'>
				<CardPattern variant={ui?.pattern ?? 3} uid={`hero-${category ?? 'all'}`} />
			</div>
			<div className='max-w-2xl lg:max-w-[62%]'>
				<h1 className='text-3xl leading-tight text-balance sm:text-4xl lg:text-5xl'>{heading}</h1>
				<p className='mt-4 text-base leading-relaxed sm:text-lg dark:text-muted-foreground'>{description}</p>
				<nav aria-label='Разделы тестов' className='mt-7'>
					<ul className='flex flex-wrap gap-2'>
						{chips.map(c => (
							<li key={c.href}>
								<Link
									href={c.href}
									aria-current={c.active ? 'page' : undefined}
									className={cn(
										'inline-flex items-center gap-1.5 rounded-full border border-neutral-950 px-3 py-1.5 text-sm font-medium transition-colors',
										c.active
											? 'bg-neutral-950 text-white dark:border-(--cat) dark:bg-(--cat) dark:text-neutral-950'
											: 'bg-white hover:bg-neutral-200 dark:border-transparent dark:bg-foreground/10 dark:hover:bg-foreground/20'
									)}
								>
									{c.title}
									<span className='opacity-70'>{c.count}</span>
								</Link>
							</li>
						))}
					</ul>
				</nav>
			</div>
			{Icon ? (
				<div aria-hidden='true' className='absolute inset-y-0 right-0 hidden w-[32%] place-items-center lg:grid'>
					<div className='animate-levitate grid h-44 w-44 place-items-center rounded-[2.75rem] border-4 border-neutral-950 bg-white text-neutral-950 [corner-shape:squircle]'>
						<Icon className='h-20 w-20' strokeWidth={1.75} />
					</div>
				</div>
			) : (
				<Spiral className='right-[3%] hidden h-[94%] lg:block' />
			)}
		</section>
	)
}
