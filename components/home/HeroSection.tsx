import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { getAllQuizzes } from '@/lib/quiz/catalog'
import { testsLabel } from '@/lib/utils/pluralize'
import { cn } from '@/lib/utils'
import { TextMorph } from '@/components/gooseui/text-morph'
import Image from 'next/image'
import { HeroPattern } from '@/components/global/HeroPattern'
import { Button } from '@/components/gooseui/button'
import { RandomQuizButton } from './RandomQuizButton'

const HEADING =
	'home-heading font-heading text-[clamp(1.5rem,8vw,4.5rem)] font-bold leading-[1.05] tracking-tight'

export function HeroSection() {
	const quizzes = getAllQuizzes()
	return (
		<section className='p-4 sm:p-6 lg:px-8'>
			<div className='relative isolate flex min-h-[36.25rem] flex-col overflow-hidden border bg-[#FFBE00] dark:bg-[#161616] rounded-3xl md:min-h-[38.75rem]'>
				<HeroPattern />
				<picture
					aria-hidden='true'
					className='pointer-events-none absolute top-0 right-[4%] aspect-[27/32] w-[min(34vw,8rem)] md:w-44 lg:w-52 xl:h-full xl:w-auto'
				>
					<source
						media='(prefers-reduced-motion: reduce)'
						srcSet='/images/spiral-still.webp'
					/>
					{/* AVIF легче в 8–14 раз. WebP остаётся браузерам, которые его не знают */}
					<source
						type='image/avif'
						media='(max-width: 79.999rem)'
						srcSet='/images/spiral-384.avif'
					/>
					<source type='image/avif' srcSet='/images/spiral-540.avif' />
					<source
						media='(max-width: 79.999rem)'
						srcSet='/images/spiral-216.webp'
					/>
					<Image
						src='/images/spiral-540.webp'
						alt=''
						width={540}
						height={640}
						unoptimized
						loading='eager'
						fetchPriority='low'
						className='h-auto w-full'
					/>
				</picture>

				<span className='absolute top-8 left-6 text-sm font-medium text-neutral-950 sm:left-8 lg:left-10 dark:text-white/80'>
					{testsLabel(quizzes.length)} онлайн
				</span>

				<div className='relative z-10 flex flex-1 flex-col justify-center px-6 py-8 sm:px-8 lg:px-10'>
					<div className='relative top-10 w-fit max-w-3xl md:top-16'>
						<div className='relative z-10'>
							<h1 className='sr-only'>
								Психологические тесты онлайн с подробным разбором результата
							</h1>
							<div
								aria-hidden='true'
								className={cn(HEADING, 'text-neutral-950 dark:text-white')}
							>
								<div>Тест на</div>
								<TextMorph
									words={[
										'тип личности',
										'темперамент',
										'стресс',
										'привязанность',
										'хронотип'
									]}
									variant='liquid'
									interval={1300}
									duration={900}
									className='dark:text-primary'
								/>
								<div className='whitespace-nowrap'>и понятный разбор</div>
							</div>
							<p className='mt-5 max-w-xl text-lg leading-relaxed font-medium text-neutral-950 sm:text-xl dark:text-white/80'>
								Личность, эмоции, отношения, карьера и деньги. Результат по
								шкалам, советы и PDF. Бесплатно и без регистрации
							</p>
							<div className='mt-8 flex flex-col gap-3 sm:flex-row'>
								<Button
									asChild
									size='lg'
									className='h-auto border border-neutral-950 bg-neutral-950 px-7 py-3 text-base font-medium text-white dark:bg-primary dark:text-neutral-950'
								>
									<Link href='/tests'>
										Все тесты
										<ArrowRight
											className='h-4 w-4'
											aria-hidden='true'
										/>
									</Link>
								</Button>
								<RandomQuizButton
									slugs={quizzes.map(q => q.slug)}
									className='h-auto border border-neutral-950 bg-white px-7 py-3 text-base font-medium text-neutral-950 dark:border-white/25 dark:bg-white/10 dark:text-white'
								/>
							</div>
						</div>
					</div>
				</div>
			</div>
		</section>
	)
}
