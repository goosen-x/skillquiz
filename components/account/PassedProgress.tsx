import Link from 'next/link'
import type { CategoryId } from '@/lib/quiz/categories'
import { CATEGORY_UI } from '@/lib/quiz/category-ui'

export interface Section {
	id: CategoryId
	title: string
	slugs: string[]
}

/** Сколько пройдено по разделам: одна клетка на каждый тест */
export function PassedProgress({ sections, passed }: { sections: Section[]; passed: Set<string> }) {
	const total = sections.reduce((sum, s) => sum + s.slugs.length, 0)
	return (
		<section className='rounded-3xl border bg-card p-5 sm:p-6' aria-labelledby='passed-title'>
			<h2 id='passed-title' className='text-xl'>
				Пройдено {passed.size} из {total}
			</h2>
			<ul className='mt-3'>
				{sections.map(({ id, title, slugs }) => {
					const done = slugs.filter(slug => passed.has(slug)).length
					return (
						<li key={id}>
							<Link href={`/tests/category/${id}`} prefetch={false} className='group block py-2'>
								<span className='flex items-baseline justify-between gap-3 text-sm'>
									<span className='font-semibold group-hover:underline group-hover:underline-offset-4'>{title}</span>
									<span className='text-muted-foreground tabular-nums'>
										{done} из {slugs.length}
									</span>
								</span>
								<span className='mt-1.5 flex gap-1' aria-hidden='true'>
									{slugs.map((slug, i) => (
										<span
											key={slug}
											className='h-3 flex-1 rounded-[0.25rem] border'
											style={i < done ? { backgroundColor: CATEGORY_UI[id].color } : undefined}
										/>
									))}
								</span>
							</Link>
						</li>
					)
				})}
			</ul>
		</section>
	)
}
