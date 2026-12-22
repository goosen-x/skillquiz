'use client'

import Autoplay from 'embla-carousel-autoplay'
import type { QuizCard as Card } from '@/lib/quiz/catalog'
import { QuizCard } from '@/components/quiz/QuizCard'
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from '@/components/ui/carousel'

export function PopularQuizzes({ cards }: { cards: Card[] }) {
	return (
		<div className='relative sm:px-12 lg:px-16'>
			<Carousel
				opts={{ align: 'start', loop: true }}
				plugins={[
					Autoplay({
						delay: 4000,
						stopOnInteraction: true,
						stopOnMouseEnter: true,
						stopOnFocusIn: true,
						breakpoints: { '(prefers-reduced-motion: reduce)': { active: false } }
					})
				]}
				className='w-full'
			>
				<CarouselContent className='-ml-4 items-stretch py-4'>
					{cards.map(q => (
						<CarouselItem key={q.slug} className='flex basis-[88%] pl-4 sm:basis-1/2 lg:basis-1/3'>
							<QuizCard quiz={q} className='w-full' />
						</CarouselItem>
					))}
				</CarouselContent>
				<CarouselPrevious className='-left-8 hidden sm:flex lg:-left-12' />
				<CarouselNext className='-right-8 hidden sm:flex lg:-right-12' />
			</Carousel>
		</div>
	)
}
