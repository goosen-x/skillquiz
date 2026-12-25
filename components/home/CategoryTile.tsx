'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Card } from '@/components/gooseui/card'

type Props = {
	href: string
	label: string
	figure: string
	color: string
}

export function CategoryTile({ href, label, figure, color }: Props) {
	const canvas = useRef<HTMLCanvasElement>(null)
	const [hover, setHover] = useState(false)
	const [focus, setFocus] = useState(false)
	const [sprite, setSprite] = useState<HTMLImageElement>()
	const active = hover || focus
	const resume = useRef<(() => void) | null>(null)
	const target = useRef(0)

	useEffect(() => {
		target.current = active ? 0.31 : 0
		if (!active || sprite) return
		const image = new window.Image()
		image.onload = () => setSprite(image)
		// Браузеру, который не знает AVIF, отдаём WebP
		image.onerror = () => {
			image.onerror = null
			image.src = `/images/figures/${figure}-spring.webp`
		}
		image.src = `/images/figures/${figure}-spring.avif`
		return () => {
			image.onload = image.onerror = null
		}
	}, [active, figure, sprite])

	useLayoutEffect(() => {
		const ctx = canvas.current?.getContext('2d')
		if (!ctx || !sprite) return
		let position = 0,
			velocity = 0,
			raf = 0
		let last = performance.now()
		const tick = (now: number) => {
			const goal = target.current
			for (
				let dt = Math.min((now - last) / 1000, 0.04);
				dt > 0;
				dt -= 1 / 120
			) {
				const step = Math.min(dt, 1 / 120)
				velocity += ((goal - position) * 220 - velocity * 13) * step
				position += velocity * step
			}
			last = now
			// The 8×8 sheet starts 12 frames before the resting pose.
			const frame = Math.max(0, Math.min(63, 12 + Math.round(position * 125)))
			const size = 288
			ctx.clearRect(0, 0, size, size)
			ctx.drawImage(
				sprite,
				(frame % 8) * size,
				Math.floor(frame / 8) * size,
				size,
				size,
				0,
				0,
				size,
				size
			)
			if (Math.abs(goal - position) > 0.0005 || Math.abs(velocity) > 0.005) {
				raf = requestAnimationFrame(tick)
			} else {
				position = goal
				velocity = 0
				raf = 0
			}
		}
		function wake() {
			if (raf) return
			last = performance.now()
			raf = requestAnimationFrame(tick)
		}
		resume.current = wake
		tick(last)
		return () => {
			cancelAnimationFrame(raf)
			resume.current = null
		}
	}, [sprite])

	useEffect(() => {
		resume.current?.()
	}, [active])

	return (
		<Link
			href={href}
			className='group block cursor-pointer rounded-3xl focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring'
			onPointerEnter={event => {
				if (
					event.pointerType !== 'touch' &&
					!matchMedia('(prefers-reduced-motion: reduce)').matches
				)
					setHover(true)
			}}
			onPointerLeave={() => setHover(false)}
			onBlur={() => setFocus(false)}
			onFocus={event => {
				if (
					event.currentTarget.matches(':focus-visible') &&
					!matchMedia('(prefers-reduced-motion: reduce)').matches
				)
					setFocus(true)
			}}
		>
			<Card
				style={{ backgroundColor: color }}
				className='relative aspect-square items-center justify-center overflow-hidden rounded-3xl border-neutral-950 p-0 shadow-none dark:border-border'
			>
				<span data-figure className='relative block size-full'>
					<Image
						src={`/images/figures/${figure}-still.webp`}
						alt=''
						fill
						unoptimized
						draggable={false}
						className={sprite ? 'invisible' : ''}
					/>
					<canvas
						ref={canvas}
						width={288}
						height={288}
						aria-hidden='true'
						className='block size-full'
					/>
				</span>
			</Card>
			<span
				style={{ '--category-color': color } as React.CSSProperties}
				className='relative mt-2 block w-fit font-heading text-base leading-tight font-semibold after:absolute after:inset-x-0 after:-bottom-0.5 after:h-0.5 after:origin-left after:scale-x-0 after:rounded-full after:bg-[var(--category-color)] group-hover:after:scale-x-100 group-focus-visible:after:scale-x-100 motion-safe:after:transition-transform motion-safe:after:duration-300 motion-safe:after:ease-in-out sm:mt-3 sm:text-lg'
			>
				{label}
			</span>
		</Link>
	)
}
