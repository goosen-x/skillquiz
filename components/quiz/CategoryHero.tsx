import Link from 'next/link'
import { LayoutGrid } from 'lucide-react'
import { getAllQuizzes, getCategoriesWithCounts } from '@/lib/quiz/catalog'
import type { CategoryId } from '@/lib/quiz/categories'
import { CATEGORY_UI } from '@/lib/quiz/category-ui'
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
	const Icon = ui?.icon ?? LayoutGrid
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
		<section className='relative isolate overflow-hidden rounded-3xl border bg-card px-5 py-8 sm:px-10 sm:py-14'>
			<div
				aria-hidden='true'
				className='pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(60%_90%_at_90%_10%,hsl(var(--primary)/0.18),transparent_70%)]'
			>
				<div className='absolute inset-0 text-primary opacity-[0.08]'>
					<CardPattern variant={ui?.pattern ?? 3} uid={`hero-${category ?? 'all'}`} />
				</div>
			</div>
			<div className='grid items-center gap-8 lg:grid-cols-[1fr_auto]'>
				<div className='min-w-0 max-w-2xl'>
					<h1 className='text-3xl leading-tight text-balance sm:text-4xl lg:text-5xl'>{heading}</h1>
					<p className='mt-4 text-base leading-relaxed text-muted-foreground sm:text-lg'>{description}</p>
					<nav aria-label='Разделы тестов' className='mt-7'>
						<ul className='flex flex-wrap gap-2'>
							{chips.map(c => (
								<li key={c.href}>
									<Link
										href={c.href}
										aria-current={c.active ? 'page' : undefined}
										className={cn(
											'inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors',
											c.active
												? 'border-primary bg-primary text-primary-foreground'
												: 'border-border bg-background hover:border-primary/50'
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
				<div aria-hidden='true' className='hidden pr-6 lg:block'>
					<div
						className={cn(
							'animate-levitate grid h-44 w-44 place-items-center rounded-[2.75rem] bg-gradient-to-br text-white shadow-2xl shadow-primary/20 [corner-shape:squircle]',
							ui?.gradient ?? 'from-violet-500 to-indigo-600'
						)}
					>
						<Icon className='h-20 w-20' strokeWidth={1.5} />
					</div>
				</div>
			</div>
		</section>
	)
}
