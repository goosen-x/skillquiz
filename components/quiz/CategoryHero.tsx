import Link from 'next/link'
import { getAllQuizzes, getCategoriesWithCounts } from '@/lib/quiz/catalog'
import type { CategoryId } from '@/lib/quiz/categories'
import { CATEGORY_UI } from '@/lib/quiz/category-ui'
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
		<section className='relative isolate overflow-hidden rounded-3xl border bg-primary px-5 py-8 text-neutral-950 sm:px-10 sm:py-14'>
			<div aria-hidden='true' className='pointer-events-none absolute inset-0 -z-10 opacity-[0.12]'>
				<CardPattern variant={ui?.pattern ?? 3} uid={`hero-${category ?? 'all'}`} />
			</div>
			<div className='max-w-2xl lg:max-w-[62%]'>
				<h1 className='text-3xl leading-tight text-balance sm:text-4xl lg:text-5xl'>{heading}</h1>
				<p className='mt-4 text-base leading-relaxed sm:text-lg'>{description}</p>
				<nav aria-label='Разделы тестов' className='mt-7'>
					<ul className='flex flex-wrap gap-2'>
						{chips.map(c => (
							<li key={c.href}>
								<Link
									href={c.href}
									aria-current={c.active ? 'page' : undefined}
									className={cn(
										'inline-flex items-center gap-1.5 rounded-full border border-neutral-950 px-3 py-1.5 text-sm font-medium transition-colors',
										c.active ? 'bg-neutral-950 text-white' : 'bg-white hover:bg-neutral-200'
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
				<div aria-hidden='true' className='absolute top-1/2 right-14 hidden -translate-y-1/2 lg:block'>
					<div className='animate-levitate grid h-44 w-44 place-items-center rounded-[2.75rem] border-4 border-neutral-950 bg-white [corner-shape:squircle]'>
						<Icon className='h-20 w-20' strokeWidth={1.75} />
					</div>
				</div>
			) : (
				<Spiral className='right-10 hidden h-[94%] lg:block' />
			)}
		</section>
	)
}
