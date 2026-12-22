import { OG_SIZE, renderOg } from '@/lib/og/render'
import { getCategoriesWithCounts } from '@/lib/quiz/catalog'
import { CATEGORY_UI } from '@/lib/quiz/category-ui'
import { testsLabel } from '@/lib/utils/pluralize'

export const alt = 'Раздел тестов на SkillQuiz'
export const size = OG_SIZE
export const contentType = 'image/png'

export function generateStaticParams() {
	return getCategoriesWithCounts().map(c => ({ category: c.id }))
}

export default async function Image({ params }: { params: Promise<{ category: string }> }) {
	const { category } = await params
	const c = getCategoriesWithCounts().find(x => x.id === category)
	if (!c) return renderOg({ eyebrow: 'Тесты', title: 'SkillQuiz' })
	return renderOg({
		eyebrow: `${testsLabel(c.count)} · бесплатно`,
		title: c.title,
		subtitle: 'Без регистрации, с подробным разбором',
		icon: CATEGORY_UI[c.id].icon,
		color: CATEGORY_UI[c.id].color
	})
}
