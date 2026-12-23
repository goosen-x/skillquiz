import { notFound } from 'next/navigation'
import { MorphLab } from './MorphLab'

export const metadata = {
	title: 'Морфинг текста',
	robots: { index: false, follow: false }
}

export default async function MorphLabPage({
	searchParams
}: {
	searchParams: Promise<{ variant?: string }>
}) {
	if (process.env.NODE_ENV !== 'development') notFound()
	return (
		<main className='container pt-5 pb-10'>
			<MorphLab initialVariant={(await searchParams).variant} />
		</main>
	)
}
