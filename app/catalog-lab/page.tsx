import { notFound } from 'next/navigation'
import { getCards } from '@/lib/quiz/catalog'
import { CatalogLab } from './CatalogLab'

export const metadata = {
	title: 'Панель каталога',
	robots: { index: false, follow: false }
}

export default function CatalogLabPage() {
	if (process.env.NODE_ENV !== 'development') notFound()
	return (
		<main className='container pt-6 pb-12'>
			<CatalogLab cards={getCards()} />
		</main>
	)
}
