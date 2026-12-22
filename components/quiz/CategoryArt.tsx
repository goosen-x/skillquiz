'use client'

import Image from 'next/image'
import { useLayoutEffect, useRef, useState } from 'react'

// Передаём текущий цвет только между разделами, сменившимися в одном коммите React.
let previousColor: string | undefined

export function CategoryBackdrop({ color }: { color: string }) {
	const ref = useRef<HTMLDivElement>(null)
	useLayoutEffect(() => {
		const layer = ref.current!
		if (
			previousColor &&
			!matchMedia('(prefers-reduced-motion: reduce)').matches
		) {
			layer.animate(
				[{ backgroundColor: previousColor }, { backgroundColor: color }],
				{
					duration: 320,
					easing: 'ease-in-out'
				}
			)
		}
		return () => {
			previousColor = getComputedStyle(layer).backgroundColor
			queueMicrotask(() => {
				previousColor = undefined
			})
		}
	}, [color])

	return (
		<div
			ref={ref}
			aria-hidden='true'
			className='absolute inset-0 -z-20 dark:left-auto dark:hidden dark:w-[46%] dark:lg:block dark:[mask-image:linear-gradient(to_right,transparent,rgba(0,0,0,0.08)_12%,rgba(0,0,0,0.3)_26%,rgba(0,0,0,0.7)_42%,rgba(0,0,0,0.92)_54%,black_66%)]'
			style={{ backgroundColor: color }}
		/>
	)
}

export function CategoryImage({
	figure,
	spiral
}: {
	figure: string
	spiral: boolean
}) {
	const [loaded, setLoaded] = useState(false)
	return (
		<Image
			src={spiral ? '/images/spiral-540.webp' : `${figure}.webp`}
			width={spiral ? 540 : 384}
			height={spiral ? 640 : 384}
			alt=''
			unoptimized
			loading='eager'
			className='h-auto w-full bg-contain bg-top bg-no-repeat lg:h-full lg:object-contain lg:object-top'
			style={
				loaded ? undefined : { backgroundImage: `url(${figure}-still.webp)` }
			}
			onLoad={() => setLoaded(true)}
		/>
	)
}
