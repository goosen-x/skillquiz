import { CategoryHero } from '@/components/quiz/CategoryHero'
import { getAllQuizzes, getCategoriesWithCounts } from '@/lib/quiz/catalog'
import { BRAND_YELLOW, CATEGORY_UI } from '@/lib/quiz/category-ui'
import { testsLabel } from '@/lib/utils/pluralize'

// Общий макет сохраняет меню и его CSS-переход при смене страницы каталога.
export default function CatalogLayout({
	children
}: {
	children: React.ReactNode
}) {
	const quizzes = getAllQuizzes()
	const sections = [
		{
			href: '/tests',
			title: 'Все',
			count: quizzes.length,
			color: BRAND_YELLOW,
			heading: 'Все тесты',
			description: `${testsLabel(quizzes.length)} о личности, эмоциях, отношениях, работе и деньгах. Каждый заканчивается разбором с диаграммой, сильными сторонами и советами.`
		},
		...getCategoriesWithCounts().map(c => ({
			category: c.id,
			href: `/tests/category/${c.id}`,
			title: c.short,
			count: c.count,
			color: CATEGORY_UI[c.id].color,
			heading: c.heading,
			breadcrumb: c.title,
			description: c.description,
			slugs: c.slugs
		}))
	]

	return (
		<main>
			<CategoryHero sections={sections} />
			<div className='container pb-12'>{children}</div>
		</main>
	)
}
