import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowUpRight, FileCode2 } from 'lucide-react'
import { Button } from '@/components/gooseui/button'
import { Breadcrumbs } from '@/components/seo/Breadcrumbs'
import { getAllPosts } from '@/lib/api'
import { getAllQuizzes, getCategoriesWithCounts } from '@/lib/quiz/catalog'
import { CATEGORY_UI } from '@/lib/quiz/category-ui'

export const metadata: Metadata = {
	title: 'Карта сайта',
	description:
		'Все тесты SkillQuiz по темам, статьи блога и информация о проекте.',
	alternates: { canonical: '/sitemap' }
}

const info = [
	{ href: '/about', title: 'О проекте' },
	{ href: '/contact', title: 'Контакты' },
	{ href: '/privacy', title: 'Политика конфиденциальности' },
	{ href: '/terms', title: 'Условия использования' }
]

const linkStyle =
	'hover:underline decoration-primary decoration-[0.1875rem] underline-offset-4'

function Links({ items }: { items: { href: string; title: string }[] }) {
	return (
		<ul className='mt-3 space-y-1.5'>
			{items.map(item => (
				<li key={item.href}>
					<Link
						href={item.href}
						prefetch={false}
						className={`inline-block py-1 text-[0.9375rem] leading-relaxed text-muted-foreground hover:text-foreground ${linkStyle}`}
					>
						{item.title}
					</Link>
				</li>
			))}
		</ul>
	)
}

export default function SitemapPage() {
	const quizzes = getAllQuizzes()
	const categories = getCategoriesWithCounts()
	const posts = getAllPosts()

	return (
		<main>
			<Breadcrumbs
				items={[
					{ name: 'Главная', url: '/' },
					{ name: 'Карта сайта', url: '/sitemap' }
				]}
			/>
			<div className='container pb-6'>
				<div className='flex flex-wrap items-center justify-between gap-4'>
					<h1 className='text-4xl sm:text-5xl'>Карта сайта</h1>
					<Button asChild variant='outline' size='lg'>
						<a href='/sitemap.xml'>
							<FileCode2 aria-hidden /> XML-карта
						</a>
					</Button>
				</div>
				<h2 className='mt-10 text-2xl sm:text-3xl'>
					<Link
						href='/tests'
						className={`inline-flex items-center gap-2 ${linkStyle}`}
					>
						Все тесты <ArrowUpRight aria-hidden />
					</Link>
				</h2>
				<div className='mt-6 columns-1 gap-10 md:columns-2 lg:columns-3'>
					{categories.map(category => {
						const { icon: Icon, color } = CATEGORY_UI[category.id]
						return (
							<section key={category.id} className='break-inside-avoid pb-8'>
								<h3 className='text-lg'>
									<Link
										href={`/tests/category/${category.id}`}
										className={`inline-flex items-center gap-3 ${linkStyle}`}
									>
										<span
											className='grid size-9 shrink-0 place-items-center rounded-xl border border-neutral-950 text-neutral-950'
											style={{ backgroundColor: color }}
										>
											<Icon className='size-5' aria-hidden />
										</span>
										{category.title}
									</Link>
								</h3>
								<Links
									items={quizzes
										.filter(q => q.category === category.id)
										.map(q => ({ href: `/tests/${q.slug}`, title: q.title }))}
								/>
							</section>
						)
					})}
				</div>
				<div className='grid gap-10 border-t pt-8 md:grid-cols-2 lg:grid-cols-3'>
					<section className='lg:col-span-2'>
						<h2 className='text-2xl'>
							<Link
								href='/blog'
								className={`inline-flex items-center gap-2 ${linkStyle}`}
							>
								Блог <ArrowUpRight aria-hidden />
							</Link>
						</h2>
						<Links
							items={posts.map(post => ({
								href: `/blog/${post.slug}`,
								title: post.title
							}))}
						/>
					</section>
					<section>
						<h2 className='text-2xl'>Проект и документы</h2>
						<Links items={info} />
					</section>
				</div>
			</div>
		</main>
	)
}
