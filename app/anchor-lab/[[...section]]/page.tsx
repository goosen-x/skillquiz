import { notFound } from 'next/navigation'
import { QuizCard } from '@/components/quiz/QuizCard'
import { getCards, getCardsByCategory } from '@/lib/quiz/catalog'
import { CATEGORY_IDS, CATEGORIES } from '@/lib/quiz/categories'

type Props = { params: Promise<{ section?: string[] }> }

export default async function CategoryPreview({ params }: Props) {
	const { section } = await params
	const category = CATEGORY_IDS.find(id => id === section?.[0])
	if (section && (section.length !== 1 || !category)) notFound()

	const cards = category ? getCardsByCategory(category) : getCards()
	return (
		<section className='mt-8'>
			<h2 className='mb-5 text-2xl' aria-live='polite'>
				{category ? CATEGORIES[category].title : 'Все тесты'}
			</h2>
			<div className='grid gap-5 md:grid-cols-2 lg:grid-cols-3'>
				{cards.map(card => (
					<QuizCard key={card.slug} quiz={card} />
				))}
			</div>
		</section>
	)
}
