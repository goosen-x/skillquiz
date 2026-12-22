'use client'

import { useLayoutEffect, useRef } from 'react'
import { cn } from '@/lib/utils'

// Как в CategoryHighlight: прошлый заголовок живёт только до конца того же коммита React.
let previousTitle: string | undefined

const TIMING = { duration: 600, fill: 'both' } as const

/** Заголовок каталога: при смене раздела перетекает из прошлого, как слова на главной */
export function CategoryTitle({
	title,
	className
}: {
	title: string
	className?: string
}) {
	const stack = useRef<HTMLDivElement>(null)
	const heading = useRef<HTMLHeadingElement>(null)
	const ghost = useRef<HTMLDivElement>(null)

	useLayoutEffect(() => {
		const from = previousTitle
		const box = stack.current!
		const old = ghost.current!
		let animations: Animation[] = []

		function clear() {
			animations.forEach(a => a.cancel())
			animations = []
			old.textContent = ''
			box.style.filter = ''
		}

		if (
			from &&
			from !== title &&
			!matchMedia('(prefers-reduced-motion: reduce)').matches
		) {
			const shown = { opacity: 1, filter: 'blur(0)' }
			const hidden = { opacity: 0, filter: 'blur(0.085em)' }
			old.textContent = from
			box.style.filter = 'url(#catalog-title-morph)'
			animations = [
				old.animate([shown, hidden], TIMING),
				heading.current!.animate([hidden, shown], TIMING)
			]
			animations[1].onfinish = clear
		}

		return () => {
			clear()
			previousTitle = title
			queueMicrotask(() => {
				previousTitle = undefined
			})
		}
	}, [title])

	return (
		<div ref={stack} data-catalog-title className='relative min-w-0 flex-1'>
			<h1 ref={heading} className={cn('flex items-center', className)}>
				{title}
			</h1>
			<div
				ref={ghost}
				aria-hidden='true'
				className={cn(
					'pointer-events-none absolute inset-0 flex items-center font-heading font-bold tracking-tight',
					className
				)}
			/>
			<svg width='0' height='0' aria-hidden='true' className='absolute'>
				<filter id='catalog-title-morph' colorInterpolationFilters='sRGB'>
					<feColorMatrix values='1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 7 -2.35' />
				</filter>
			</svg>
		</div>
	)
}
