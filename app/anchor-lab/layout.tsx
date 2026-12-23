import { notFound } from 'next/navigation'
import { HeroPattern } from '@/components/global/HeroPattern'
import { CategoryImage } from '@/components/quiz/CategoryArt'
import { getCategoriesWithCounts, getAllQuizzes } from '@/lib/quiz/catalog'
import { BRAND_YELLOW, CATEGORY_UI } from '@/lib/quiz/category-ui'
import { AnchorNavigation } from '@/components/quiz/AnchorNavigation'

export const metadata = {
	title: 'Тесты по темам',
	robots: { index: false, follow: false }
}

export default function AnchorLab({ children }: { children: React.ReactNode }) {
	if (process.env.NODE_ENV !== 'development') notFound()

	const items = [
		{
			href: '/anchor-lab',
			title: 'Все',
			count: getAllQuizzes().length,
			color: BRAND_YELLOW
		},
		...getCategoriesWithCounts().map(c => ({
			href: `/anchor-lab/${c.id}`,
			title: c.short,
			count: c.count,
			color: CATEGORY_UI[c.id].color
		}))
	]

	return (
		<main className='container py-8'>
			<section className='relative isolate overflow-hidden rounded-3xl border bg-primary px-5 py-8 text-neutral-950 sm:px-10 sm:py-14 dark:bg-card dark:text-foreground'>
				<HeroPattern />
				<div className='max-w-2xl lg:max-w-[62%]'>
					<h1 className='text-3xl sm:text-4xl xl:text-5xl'>Тесты по темам</h1>
					<AnchorNavigation items={items} />
				</div>
				<picture className='pointer-events-none absolute inset-y-0 right-0 hidden w-[32%] lg:block'>
					<source
						media='(prefers-reduced-motion: reduce)'
						srcSet='/images/spiral-still.webp'
					/>
					<CategoryImage figure='/images/spiral' spiral />
				</picture>
			</section>
			{children}
		</main>
	)
}
