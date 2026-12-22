'use client'

import { useRouter } from 'next/navigation'

export function RandomQuizButton({ slugs, className }: { slugs: string[]; className?: string }) {
	const router = useRouter()
	return (
		<button
			type='button'
			className={className}
			onClick={() => router.push(`/tests/${slugs[Math.floor(Math.random() * slugs.length)]}`)}
		>
			Случайный тест
		</button>
	)
}
