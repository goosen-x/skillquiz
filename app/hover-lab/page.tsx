import { notFound } from 'next/navigation'
import { getCategoriesWithCounts } from '@/lib/quiz/catalog'
import { CATEGORY_UI } from '@/lib/quiz/category-ui'
import { HoverLab } from './HoverLab'

export const metadata = {
	title: 'Анимация категорий',
	robots: { index: false, follow: false }
}

export default function HoverLabPage() {
	if (process.env.NODE_ENV !== 'development') notFound()
	const choices = getCategoriesWithCounts().map(({ id, short }) => ({
		label: short,
		figure: CATEGORY_UI[id].figure,
		color: CATEGORY_UI[id].color
	}))
	return <HoverLab choices={choices} />
}
