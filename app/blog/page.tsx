import type { Metadata } from 'next'
import { getAllPosts } from '@/lib/api'
import { getQuiz } from '@/lib/quiz/catalog'
import { CATEGORY_UI } from '@/lib/quiz/category-ui'
import { CATEGORY_IDS, CATEGORIES } from '@/lib/quiz/categories'
import { JsonLd } from '@/components/seo/JsonLd'
import { BlogListing } from '@/components/blog/BlogListing'
import { SITE } from '@/lib/site'
import { formatDate } from '@/lib/utils'
import { readingMinutes } from '@/lib/utils/reading'

const TITLE = 'Блог о психологии, привычках и самопознании'
const DESCRIPTION =
	'Статьи о характере, отношениях, работе, привычках и деньгах. Примеры из жизни, упражнения и тесты для самопроверки.'

export const metadata: Metadata = {
	title: TITLE,
	description: DESCRIPTION,
	alternates: { canonical: '/blog' },
	openGraph: { url: `${SITE.url}/blog`, title: TITLE, description: DESCRIPTION }
}

export default function BlogPage() {
	const posts = getAllPosts().map(
		({ slug, title, excerpt, coverImage, date, content, tests }) => ({
			slug,
			title,
			excerpt,
			coverImage,
			date,
			dateLabel: formatDate(date, 'ru-RU'),
			minutes: readingMinutes(content),
			category: getQuiz(tests[0] ?? '')?.category
		})
	)
	const categories = CATEGORY_IDS.map(id => ({
		id,
		label: CATEGORIES[id].short,
		color: CATEGORY_UI[id].color,
		count: posts.filter(post => post.category === id).length
	})).filter(category => category.count > 0)
	return (
		<main>
			<JsonLd
				data={{
					'@context': 'https://schema.org',
					'@type': 'Blog',
					name: `Блог ${SITE.name}`,
					url: `${SITE.url}/blog`,
					description: DESCRIPTION,
					publisher: { '@id': `${SITE.url}#organization` },
					inLanguage: 'ru',
					blogPost: posts.map(p => ({
						'@type': 'BlogPosting',
						headline: p.title,
						image: p.coverImage ? SITE.url + p.coverImage : undefined,
						description: p.excerpt,
						url: `${SITE.url}/blog/${p.slug}`,
						datePublished: p.date
					}))
				}}
			/>
			<div className='container pt-10 pb-24'>
				<div className='mb-10 lg:mb-12'>
					<h1 className='text-5xl md:text-7xl'>Блог</h1>
					<p className='mt-4 max-w-2xl text-lg text-muted-foreground'>
						Как мы принимаем решения, строим отношения и справляемся со стрессом
						на работе и дома
					</p>
				</div>
				{posts.length ? (
					<BlogListing posts={posts} categories={categories} />
				) : (
					<p>Статей пока нет.</p>
				)}
			</div>
		</main>
	)
}
