import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { JsonLd } from '@/components/seo/JsonLd'
import { CatalogText, faqJsonLd } from '@/components/quiz/CatalogText'
import { Catalog } from '@/components/quiz/Catalog'
import { getCardsByCategory, getCategoriesWithCounts } from '@/lib/quiz/catalog'
import { CATEGORIES, isCategoryId } from '@/lib/quiz/categories'
import { CATEGORY_TEXTS } from '@/lib/quiz/category-texts'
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
		openGraph: {
			url: `${SITE.url}/tests/category/${category}`,
			title: c.seoTitle,
			description: c.seoDescription,
			images: [{ url: `/tests/category/${category}/opengraph-image`, alt: c.title, width: 1200, height: 630 }]
		}
	}
}

export default async function CategoryPage({ params }: Props) {
	const { category } = await params
	if (!isCategoryId(category)) notFound()
	const c = CATEGORIES[category]
	const cards = getCardsByCategory(category)
	const url = `${SITE.url}/tests/category/${category}`
	return (
		<>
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
			<div className='mt-8'>
				<Catalog cards={cards} />
			</div>
			<CatalogText {...CATEGORY_TEXTS[category]} faq={c.faq} slugs={cards.map(q => q.slug)} />
		</>
	)
}
