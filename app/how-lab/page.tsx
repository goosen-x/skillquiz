import { notFound } from 'next/navigation'
import { HowLab } from './HowLab'

export const metadata = {
	title: 'Как устроены тесты',
	robots: { index: false, follow: false }
}

export default function Page() {
	if (process.env.NODE_ENV !== 'development') notFound()
	return <HowLab />
}
