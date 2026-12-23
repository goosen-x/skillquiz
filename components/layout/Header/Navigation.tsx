'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import { NAV_ITEMS } from './nav'

export function Navigation() {
	const pathname = usePathname()
	return (
		<nav aria-label='Основная навигация' className='hidden items-center gap-1 md:flex'>
			{NAV_ITEMS.map(({ href, label, match }) => {
				const active = match(pathname)
				return (
					<Link
						key={href}
						href={href}
						aria-current={active ? 'page' : undefined}
						className={cn(
							'control-hover cursor-pointer rounded-[var(--radius)] px-3.5 py-2 text-sm font-medium',
							active
								? 'bg-primary/25 text-ink'
								: 'text-muted-foreground'
						)}
					>
						{label}
					</Link>
				)
			})}
		</nav>
	)
}
