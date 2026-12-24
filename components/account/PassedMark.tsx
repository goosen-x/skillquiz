'use client'

import { CircleCheck } from 'lucide-react'
import { useHistory } from '@/lib/account/history'

/** Отметка на карточке теста, который человек уже прошёл */
export function PassedMark({ slug }: { slug: string }) {
	const passed = useHistory().entries.some(e => e.quiz === slug)
	if (!passed) return null
	return (
		<span className='inline-flex items-center gap-1 font-semibold text-foreground'>
			<CircleCheck className='h-3.5 w-3.5 text-success' aria-hidden='true' />
			Пройден
		</span>
	)
}
