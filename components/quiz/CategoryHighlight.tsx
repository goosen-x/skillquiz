'use client'

import { useLayoutEffect, useRef, type ReactNode } from 'react'

// Next remounts the catalog on navigation. Carry only the current frame
// between the old and new header in the same commit, including rapid clicks.
let lastFrame: { href: string; mask?: string } | undefined

export function CategoryHighlight({
	children,
	value
}: {
	children: ReactNode
	value: string
}) {
	const ref = useRef<HTMLLIElement>(null)
	useLayoutEffect(() => {
		const layer = ref.current!
		const group = layer.parentElement!
		const selected = group.querySelector<HTMLElement>('[aria-current="page"]')!
		const bounds = group.getBoundingClientRect()
		if (!bounds.width || !bounds.height) return
		function mask(item: Element) {
			const cell = item.getBoundingClientRect()
			const top = ((cell.top - bounds.top) * 100) / bounds.height
			const right = ((bounds.right - cell.right) * 100) / bounds.width
			const bottom = ((bounds.bottom - cell.bottom) * 100) / bounds.height
			const left = ((cell.left - bounds.left) * 100) / bounds.width
			return `inset(${top}% ${right}% ${bottom}% ${left}% round 2rem)`
		}
		const target = mask(selected)
		const previous = Array.from(group.querySelectorAll('a')).find(
			link => link.getAttribute('href') === lastFrame?.href
		)
		const from = lastFrame?.mask ?? (previous && mask(previous))
		lastFrame = undefined
		let slide: Animation | undefined
		if (
			from &&
			from !== target &&
			!matchMedia('(prefers-reduced-motion: reduce)').matches
		) {
			group.dataset.sliding = ''
			slide = layer.animate([{ clipPath: from }, { clipPath: target }], {
				duration: 320,
				easing: 'cubic-bezier(.22,.8,.24,1)',
				fill: 'both'
			})
			slide.onfinish = () => {
				delete group.dataset.sliding
				slide?.cancel()
			}
		}
		return () => {
			lastFrame = {
				href: selected.getAttribute('href')!,
				mask:
					slide?.playState === 'running'
						? getComputedStyle(layer).clipPath
						: undefined
			}
			queueMicrotask(() => {
				lastFrame = undefined
			})
			slide?.cancel()
			delete group.dataset.sliding
		}
	}, [value])
	return (
		<li ref={ref} aria-hidden='true' className='catalog-highlight'>
			{children}
		</li>
	)
}
