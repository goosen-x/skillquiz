import type { Metadata } from 'next'
import { Breadcrumbs } from '@/components/seo/Breadcrumbs'
import { JsonLd } from '@/components/seo/JsonLd'
import { CategoryHero } from '@/components/quiz/CategoryHero'
import { Catalog } from '@/components/quiz/Catalog'
import { getCards } from '@/lib/quiz/catalog'
import { SITE } from '@/lib/site'
import { testsLabel } from '@/lib/utils/pluralize'

const TITLE = 'Все психологические тесты онлайн: каталог'
const DESCRIPTION =
	'Каталог бесплатных тестов: личность и темперамент, стресс и эмоции, отношения, карьера, мышление, привычки и финансы. Подробный разбор, PDF, без регистрации.'

export const metadata: Metadata = {
	title: TITLE,
	description: DESCRIPTION,
	alternates: { canonical: '/tests' },
	openGraph: { url: `${SITE.url}/tests`, title: TITLE, description: DESCRIPTION }
}

export default function TestsPage() {
	const cards = getCards()
	return (
		<main>
			<JsonLd
				data={{
					'@context': 'https://schema.org',
					'@type': 'CollectionPage',
					name: TITLE,
					description: DESCRIPTION,
					url: `${SITE.url}/tests`,
					isPartOf: { '@id': `${SITE.url}#website` },
					mainEntity: {
						'@type': 'ItemList',
						numberOfItems: cards.length,
						itemListElement: cards.map((c, i) => ({
							'@type': 'ListItem',
							position: i + 1,
							url: `${SITE.url}/tests/${c.slug}`,
							name: c.title
						}))
					}
				}}
			/>
			<Breadcrumbs
				items={[
					{ name: 'Главная', url: '/' },
					{ name: 'Тесты', url: '/tests' }
				]}
			/>
			<div className='container pb-12'>
				<CategoryHero
					heading='Все тесты'
					description={`${testsLabel(cards.length)} о личности, эмоциях, отношениях, работе и деньгах. Каждый заканчивается разбором с диаграммой, сильными сторонами и советами.`}
				/>
				<div className='mt-8'>
					<Catalog cards={cards} />
				</div>
			</div>
		</main>
	)
}
