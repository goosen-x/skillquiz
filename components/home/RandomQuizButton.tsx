'use client'

import { Button } from '@/components/gooseui/button'
import { useRouter } from 'next/navigation'

export function RandomQuizButton({ slugs, className }: { slugs: string[]; className?: string }) {
	const router = useRouter()
	return (
		<Button
			variant='outline'
			type='button'
			className={className}
			onClick={() => router.push(`/tests/${slugs[Math.floor(Math.random() * slugs.length)]}`)}
		>
			Случайный тест
		</Button>
	)
}
