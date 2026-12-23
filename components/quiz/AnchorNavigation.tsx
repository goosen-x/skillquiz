'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Button } from '@/components/gooseui/button'
import styles from './AnchorNavigation.module.css'

export type NavigationItem = {
	href: string
	title: string
	count: number
	color: string
}

function Label({ item }: { item: NavigationItem }) {
	return (
		<>
			{item.title}
			<span className='opacity-70'>{item.count}</span>
		</>
	)
}

export function AnchorNavigation({ items }: { items: NavigationItem[] }) {
	const pathname = usePathname()
	const current = items.find(item => item.href === pathname)
	const grid =
		'grid grid-cols-2 gap-2 min-[28rem]:grid-cols-3 min-[34rem]:grid-cols-4'
	const cell =
		'flex items-center justify-center gap-1.5 border px-1 py-1.5 text-sm font-medium whitespace-nowrap'

	return (
		<nav
			aria-label='Разделы тестов'
			className={`mt-7 ${styles.menu}`}
			style={{ '--cat': current?.color } as React.CSSProperties}
		>
			<ul className={grid}>
				{items.map(item => (
					<li key={item.href}>
						<Button
							asChild
							variant='outline'
							className={`${cell} h-auto w-full rounded-full border-neutral-950 bg-white transition-none hover:scale-100 hover:bg-neutral-200 hover:text-neutral-950 active:scale-100 dark:border-transparent dark:bg-neutral-700 dark:hover:bg-neutral-600 dark:hover:text-foreground`}
						>
							<Link
								href={item.href}
								scroll={false}
								aria-current={item === current ? 'page' : undefined}
							>
								<Label item={item} />
							</Link>
						</Button>
					</li>
				))}
			</ul>
			{current && (
				<div data-category-marker className={styles.marker} aria-hidden='true'>
					<div className={`${grid} ${styles.labels}`}>
						{items.map(item => (
							<span key={item.href} className={`${cell} border-transparent`}>
								<Label item={item} />
							</span>
						))}
					</div>
				</div>
			)}
		</nav>
	)
}
