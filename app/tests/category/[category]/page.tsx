import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { Breadcrumbs } from '@/components/seo/Breadcrumbs'
import { JsonLd } from '@/components/seo/JsonLd'
import { CategoryHero } from '@/components/quiz/CategoryHero'
import { CatalogText, faqJsonLd } from '@/components/quiz/CatalogText'
import { Catalog } from '@/components/quiz/Catalog'
import { getCardsByCategory, getCategoriesWithCounts } from '@/lib/quiz/catalog'
import { CATEGORIES, isCategoryId } from '@/lib/quiz/categories'
import { SITE } from '@/lib/site'

type Props = { params: Promise<{ category: string }> }

export const dynamicParams = false

export function generateStaticParams() {
	return getCategoriesWithCounts().map(c => ({ category: c.id }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
	const { category } = await params
	if (!isCategoryId(category)) return {}
	const c = CATEGORIES[category]
	return {
		title: c.seoTitle,
		description: c.seoDescription,
		alternates: { canonical: `/tests/category/${category}` },
		openGraph: { url: `${SITE.url}/tests/category/${category}`, title: c.seoTitle, description: c.seoDescription }
	}
}

export default async function CategoryPage({ params }: Props) {
	const { category } = await params
	if (!isCategoryId(category)) notFound()
	const c = CATEGORIES[category]
	const cards = getCardsByCategory(category)
	const url = `${SITE.url}/tests/category/${category}`
	return (
		<main>
			<JsonLd
				data={[
					{
						'@context': 'https://schema.org',
						'@type': 'CollectionPage',
						name: c.title,
						description: c.seoDescription,
						url,
						isPartOf: { '@id': `${SITE.url}#website` },
						mainEntity: {
							'@type': 'ItemList',
							numberOfItems: cards.length,
							itemListElement: cards.map((q, i) => ({
								'@type': 'ListItem',
								position: i + 1,
								url: `${SITE.url}/tests/${q.slug}`,
								name: q.title
							}))
						}
					},
					faqJsonLd(c.faq)
				]}
			/>
			<Breadcrumbs
				items={[
					{ name: 'Главная', url: '/' },
					{ name: 'Тесты', url: '/tests' },
					{ name: c.title, url: `/tests/category/${category}` }
				]}
			/>
			<div className='container pb-12'>
				<CategoryHero heading={`${c.title}: тесты онлайн`} description={c.description} category={category} />
				<div className='mt-8'>
					<Catalog cards={cards} />
				</div>
				<CatalogText heading='С какого теста начать' paragraphs={c.about} faq={c.faq} slugs={cards.map(q => q.slug)} />
			</div>
		</main>
	)
}
