'use client'

import Link from 'next/link'
import { CircleCheck } from 'lucide-react'
import { useHistory } from '@/lib/account/history'

/** Под результатом. Тому, кто открыл чужую ссылку, не показываем: в его истории этого прохождения нет */
export function SavedNote({ quiz, code }: { quiz: string; code: string }) {
	const saved = useHistory().entries.some(e => e.quiz === quiz && e.code === code)
	if (!saved) return null
	return (
		<p className='mt-5 flex items-center gap-2 text-sm text-muted-foreground' data-testid='result-saved' data-no-print>
			<CircleCheck className='size-4 shrink-0 text-success' aria-hidden='true' />
			<span>
				Результат сохранён в{' '}
				<Link href='/account' className='font-semibold text-foreground underline underline-offset-2'>
					личном кабинете
				</Link>
			</span>
		</p>
	)
}
