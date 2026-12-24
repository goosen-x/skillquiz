import type { Metadata } from 'next'
import { AccountView } from '@/components/account/AccountView'
import { Breadcrumbs } from '@/components/seo/Breadcrumbs'
import { getAllQuizzes, getCards, getCategoriesWithCounts, getRelatedCards, getStarterCards } from '@/lib/quiz/catalog'
import { NOINDEX } from '@/lib/seo/noindex'

export const metadata: Metadata = {
	title: 'Личный кабинет',
	description: 'Ваши результаты тестов на SkillQuiz: все попытки с датами, начатые тесты и что пройти дальше.',
	alternates: { canonical: '/account' },
	robots: NOINDEX
}

export default function AccountPage() {
	return (
		<main>
			<Breadcrumbs
				items={[
					{ name: 'Главная', url: '/' },
					{ name: 'Личный кабинет', url: '/account' }
				]}
			/>
			<div className='container pb-6'>
				<h1 className='mb-6 text-4xl sm:mb-8 sm:text-5xl'>Личный кабинет</h1>
				<AccountView
					cards={getCards()}
					sections={getCategoriesWithCounts().map(({ id, short, slugs }) => ({ id, title: short, slugs }))}
					related={Object.fromEntries(getAllQuizzes().map(q => [q.slug, getRelatedCards(q).map(card => card.slug)]))}
					starters={getStarterCards().map(card => card.slug)}
				/>
			</div>
		</main>
	)
}
