'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { UserRound } from 'lucide-react'
import { ICON_BUTTON, ICON_BUTTON_HOVER } from '@/components/ui/icon-button'
import { useHistory } from '@/lib/account/history'
import { passedQuizzes } from '@/lib/account/overview'
import { cn } from '@/lib/utils'
import { testsLabel } from '@/lib/utils/pluralize'

/** Кнопка кабинета в шапке. На значке число пройденных тестов */
export function AccountLink() {
	const active = usePathname() === '/account'
	const passed = passedQuizzes(useHistory().entries).size
	return (
		<Link
			href='/account'
			prefetch={false}
			aria-label={passed ? `Личный кабинет, пройдено: ${testsLabel(passed)}` : 'Личный кабинет'}
			aria-current={active ? 'page' : undefined}
			className={cn(ICON_BUTTON, ICON_BUTTON_HOVER, 'relative', active && 'bg-primary text-primary-foreground')}
		>
			<UserRound aria-hidden='true' />
			{passed > 0 && (
				<span
					aria-hidden='true'
					className='absolute -top-1.5 -right-1.5 grid h-5 min-w-5 place-items-center rounded-full border border-neutral-950 bg-primary px-1 text-[0.6875rem] leading-none font-bold text-primary-foreground tabular-nums'
				>
					{passed}
				</span>
			)}
		</Link>
	)
}
