'use client'

import styles from './CategoryCarousel.module.css'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { useEffect, useRef, type ReactElement } from 'react'
import {
	Carousel,
	CarouselItem,
	CarouselNext,
	CarouselPrevious
} from '@/components/gooseui/carousel'
import { ICON_BUTTON, ICON_BUTTON_HOVER } from '@/components/ui/icon-button'
import { cn } from '@/lib/utils'

// Рамка у недоступной кнопки остаётся чёрной, бледнеет только стрелка
const ARROW = cn(ICON_BUTTON, ICON_BUTTON_HOVER, 'disabled:opacity-100 disabled:[&_svg]:opacity-30')

export function CategoryCarousel({
	tiles,
	label = 'Категории тестов'
}: {
	tiles: ReactElement[]
	label?: string
}) {
	const carousel = useRef<HTMLDivElement>(null)
	useEffect(() => {
		const root = carousel.current?.querySelector(
			'[data-slot="carousel-viewport"]'
		)
		if (!root) return
		const observer = new IntersectionObserver(
			entries => {
				for (const entry of entries) {
					if (
						entry.isIntersecting &&
						entry.intersectionRatio < 0.995 &&
						entry.rootBounds
					) {
						entry.target.setAttribute(
							'data-clipped',
							entry.boundingClientRect.left < entry.rootBounds.left
								? 'left'
								: 'right'
						)
					} else {
						entry.target.removeAttribute('data-clipped')
					}
				}
			},
			{ root, threshold: [0, 0.995] }
		)
		root
			.querySelectorAll('[data-carousel-item]')
			.forEach(item => observer.observe(item))
		return () => observer.disconnect()
	}, [tiles.length])

	return (
		<Carousel
			ref={carousel}
			aria-label={label}
			onClickCapture={event => {
				const button = (event.target as Element).closest<HTMLButtonElement>(
					'button:enabled'
				)
				if (!button || matchMedia('(prefers-reduced-motion: reduce)').matches)
					return
				const direction =
					button.dataset.slot === 'carousel-next'
						? 1
						: button.dataset.slot === 'carousel-previous'
							? -1
							: 0
				if (!direction) return
				const figures =
					event.currentTarget.querySelectorAll<HTMLElement>('[data-figure]')
				figures.forEach((figure, index) => {
					const order = direction > 0 ? index : figures.length - 1 - index
					const transform = (amount: number) =>
						`translateX(${amount * direction * 5}%) rotate(${amount * direction * 7}deg)`
					const from = getComputedStyle(figure).transform
					figure.getAnimations().forEach(animation => animation.cancel())
					figure.animate(
						[
							{ transform: from, easing: 'ease-out' },
							{ transform: transform(1), offset: 0.2, easing: 'ease-in-out' },
							{
								transform: transform(-0.6),
								offset: 0.46,
								easing: 'ease-in-out'
							},
							{
								transform: transform(0.28),
								offset: 0.67,
								easing: 'ease-in-out'
							},
							{
								transform: transform(-0.1),
								offset: 0.85,
								easing: 'ease-in-out'
							},
							{ transform: transform(0) }
						],
						{
							duration: 620,
							delay: order * 14,
							fill: 'backwards',
							easing: 'linear'
						}
					)
				})
			}}
			aria-roledescription='Карусель'
			className={
				styles.carousel +
				' mt-6 sm:mt-8 [&_[data-slot=carousel-viewport]]:pb-1 lg:[&_[data-slot=carousel-viewport]]:gap-6'
			}
		>
			{tiles.map((tile, index) => (
				<CarouselItem
					key={tile.key}
					aria-label={`${index + 1} из ${tiles.length}`}
					aria-roledescription='Слайд'
					className='w-[43%] sm:w-[29%] lg:w-[21%] xl:w-[17.5%]'
				>
					{tile}
				</CarouselItem>
			))}
			<CarouselPrevious
				aria-label='Предыдущий раздел'
				className={cn(
					ARROW,
					'group-data-[orientation=horizontal]/carousel:left-auto group-data-[orientation=horizontal]/carousel:right-12 group-data-[orientation=horizontal]/carousel:-top-10 sm:group-data-[orientation=horizontal]/carousel:-top-14'
				)}
			>
				<ArrowLeft aria-hidden='true' />
			</CarouselPrevious>
			<CarouselNext
				aria-label='Следующий раздел'
				className={cn(
					ARROW,
					'group-data-[orientation=horizontal]/carousel:right-0 group-data-[orientation=horizontal]/carousel:-top-10 sm:group-data-[orientation=horizontal]/carousel:-top-14'
				)}
			>
				<ArrowRight aria-hidden='true' />
			</CarouselNext>
		</Carousel>
	)
}
