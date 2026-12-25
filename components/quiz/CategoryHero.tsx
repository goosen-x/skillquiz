'use client'

import { usePathname } from 'next/navigation'
import { Breadcrumbs } from '@/components/seo/Breadcrumbs'
import { HeroPattern } from '@/components/global/HeroPattern'
import { CATEGORY_UI } from '@/lib/quiz/category-ui'
import type { CategoryId } from '@/lib/quiz/categories'
import { cn, formatDescription } from '@/lib/utils'
import { AnchorNavigation, type NavigationItem } from './AnchorNavigation'
import { CategoryTitle } from './CategoryTitle'
import { CategoryImage } from './CategoryArt'

type Section = NavigationItem & {
	category?: CategoryId
	heading: string
	breadcrumb?: string
	description: string
	slugs?: string[]
}

export function CategoryHero({ sections }: { sections: Section[] }) {
	const pathname = usePathname()
	const current = sections.find(item => item.href === pathname) ?? sections[0]
	const { category, heading, description } = current
	const ui = category ? CATEGORY_UI[category] : null
	const figure = ui ? `/images/figures/${ui.figure}` : '/images/spiral'
	const crumbs = [
		{ name: 'Главная', url: '/' },
		{ name: 'Тесты', url: '/tests' }
	]
	if (category) crumbs.push({ name: current.breadcrumb ?? current.title, url: current.href })

	return (
		<>
			<Breadcrumbs items={crumbs} />
			<div className='container'>
				<section
					data-catalog-hero
					data-page-accent={category}
					className='relative isolate overflow-hidden rounded-3xl border px-5 py-8 text-neutral-950 sm:px-10 sm:py-14 dark:bg-card dark:text-foreground'
				>
					<div
						aria-hidden='true'
						className='absolute inset-0 -z-20 motion-safe:transition-colors motion-safe:duration-[320ms] motion-safe:ease-in-out dark:left-auto dark:hidden dark:w-[46%] dark:lg:block dark:[mask-image:linear-gradient(to_right,transparent,rgba(0,0,0,0.08)_12%,rgba(0,0,0,0.3)_26%,rgba(0,0,0,0.7)_42%,rgba(0,0,0,0.92)_54%,black_66%)]'
						style={{ backgroundColor: current.color }}
					/>
					<HeroPattern category={category} slugs={current.slugs} />
					<div className='max-w-2xl lg:max-w-[62%]'>
						<div className='flex min-h-[clamp(3.5rem,25vw_-_1.5rem,9rem)] items-center justify-between gap-2 lg:min-h-0'>
							<CategoryTitle
								title={heading}
								className='min-h-[3lh] text-[clamp(1.25rem,8.5vw_-_0.5rem,2rem)] leading-[1.06] text-balance sm:text-[2.375rem] md:min-h-[2lh] md:text-[2.5rem] lg:text-[2.875rem] xl:text-[3.5rem]'
							/>
							<picture
								key={figure}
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
								{/* AVIF легче в 6–14 раз. WebP остаётся браузерам, которые его не знают */}
								{!ui && (
									<source
										type='image/avif'
										media='(max-width: 63.999rem)'
										srcSet={`${figure}-384.avif`}
									/>
								)}
								<source
									type='image/avif'
									srcSet={`${figure}${ui ? '' : '-540'}.avif`}
								/>
								<source
									media='(max-width: 63.999rem)'
									srcSet={`${figure}-${ui ? 180 : 216}.webp`}
								/>
								<CategoryImage figure={figure} spiral={!ui} />
							</picture>
						</div>
						<p
							key={description}
							className='mt-4 min-h-[6lh] text-base leading-relaxed min-[24.375rem]:min-h-[5lh] min-[28rem]:min-h-[4lh] min-[34rem]:min-h-[3lh] sm:min-h-[4lh] sm:text-lg md:min-h-[3lh] dark:text-muted-foreground'
						>
							{formatDescription(description)}
						</p>
						<AnchorNavigation items={sections} />
					</div>
				</section>
			</div>
		</>
	)
}
