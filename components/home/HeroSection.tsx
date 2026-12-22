import type { CSSProperties } from 'react'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { getAllQuizzes } from '@/lib/quiz/catalog'
import { CATEGORIES } from '@/lib/quiz/categories'
import { testsLabel } from '@/lib/utils/pluralize'
import { cn } from '@/lib/utils'
import { FlipFadeText } from '@/components/ui/flip-fade-text'
import { DitherHeroBackground } from './DitherHeroBackground'
import { RandomQuizButton } from './RandomQuizButton'

/** Вогнутый угол: блок цвета страницы плавно врезается в тёмный кадр */
function Notch({ focal, className, transform }: { focal: string; className: string; transform: string }) {
	return (
		<span
			aria-hidden='true'
			className={cn('pointer-events-none absolute z-0 h-12 w-12', className)}
			style={{
				background: `radial-gradient(circle at ${focal}, transparent 47.5px, hsl(var(--background)) 48px)`,
				transform
			}}
		/>
	)
}

const FEATHER =
	'linear-gradient(to right, transparent 0%, black 15%, black 85%, transparent 100%), linear-gradient(to bottom, transparent 0%, black 15%, black 85%, transparent 100%)'
const featherMask: CSSProperties = { maskImage: FEATHER, WebkitMaskImage: FEATHER, maskComposite: 'intersect' }

const HERO_CATEGORIES = ['career', 'emotions', 'personality', 'relationships'] as const

const HEADING = 'font-heading text-[clamp(1.5rem,8vw,4.5rem)] font-bold leading-[1.05] tracking-tight'

export function HeroSection() {
	const quizzes = getAllQuizzes()
	return (
		<section className='p-4 sm:p-6 lg:px-8'>
			<div
				className='relative flex min-h-[580px] flex-col overflow-hidden bg-[#0b0716] md:min-h-[calc(100dvh-var(--chrome-h,4rem)-3rem)]'
				style={{ clipPath: 'inset(0 round 0 1.5rem 1.5rem 1.5rem)' }}
			>
				<DitherHeroBackground />

				<div className='absolute top-0 left-0 z-20 flex min-h-20 items-center rounded-br-3xl bg-background px-6 py-4'>
					<Notch focal='bottom right' className='bottom-0 left-0' transform='translateY(100%)' />
					<Notch focal='bottom right' className='top-0 right-0' transform='translateX(100%)' />
					<span className='relative z-10 text-sm font-medium text-muted-foreground'>
						{testsLabel(quizzes.length)} онлайн
					</span>
				</div>

				<nav
					aria-label='Популярные разделы'
					className='absolute top-0 right-0 z-20 hidden rounded-bl-3xl bg-background p-6 md:block lg:p-8'
				>
					<Notch focal='bottom left' className='right-0 bottom-0' transform='translateY(100%)' />
					<Notch focal='bottom left' className='top-0 left-0' transform='translateX(-100%)' />
					<ul className='relative z-10 flex flex-col items-end gap-2.5'>
						{HERO_CATEGORIES.map((id, i) => (
							<li key={id}>
								<Link href={`/tests/category/${id}`} className='group inline-flex items-baseline gap-x-3'>
									<span aria-hidden='true' className='font-mono text-[10px] tracking-[0.22em] text-muted-foreground'>
										0{i + 1}
									</span>
									<span className='font-medium tracking-tight text-muted-foreground transition-colors group-hover:text-primary'>
										{CATEGORIES[id].title}
									</span>
								</Link>
							</li>
						))}
					</ul>
				</nav>

				<div className='relative z-10 flex flex-1 flex-col justify-center px-6 py-8 sm:px-8 lg:px-10'>
					<div className='relative top-10 w-fit max-w-3xl md:top-16'>
						<div
							aria-hidden='true'
							className='pointer-events-none absolute -inset-24 z-0 bg-black/30'
							style={{ backdropFilter: 'blur(10px)', WebkitBackdropFilter: 'blur(10px)', ...featherMask }}
						/>
						<div className='relative z-10'>
							<h1 className='sr-only'>Психологические тесты онлайн с подробным разбором результата</h1>
							<div aria-hidden='true' className={cn(HEADING, 'text-white [text-shadow:0_2px_24px_rgba(0,0,0,0.5)]')}>
								<div>Тест на</div>
								<FlipFadeText
									words={['тип личности', 'темперамент', 'стресс', 'привязанность', 'хронотип']}
									interval={5000}
									className='justify-start'
									textClassName='text-[#a792ff]'
								/>
								<div className='whitespace-nowrap'>и понятный разбор</div>
							</div>
							<p className='mt-5 max-w-xl text-lg leading-relaxed text-white/85 [text-shadow:0_1px_16px_rgba(0,0,0,0.6)] sm:text-xl'>
								Личность, эмоции, отношения, карьера и деньги. Результат по шкалам, советы и PDF. Бесплатно и без
								регистрации.
							</p>
							<div className='mt-8 flex flex-col gap-3 sm:flex-row'>
								<Link
									href='/tests'
									className='group inline-flex items-center justify-center gap-2 rounded-full bg-[#6D4AFF] px-7 py-3 font-medium text-white shadow-lg shadow-[#6D4AFF]/30 transition-colors [corner-shape:squircle] hover:bg-[#7d5dff]'
								>
									Все тесты
									<ArrowRight className='h-4 w-4 transition-transform group-hover:translate-x-1' aria-hidden='true' />
								</Link>
								<RandomQuizButton
									slugs={quizzes.map(q => q.slug)}
									className='inline-flex items-center justify-center rounded-full border-2 border-[#6D4AFF] bg-[#0b0716]/40 px-7 py-3 font-medium text-white backdrop-blur-sm transition-colors hover:bg-[#6D4AFF]/30'
								/>
							</div>
						</div>
					</div>
				</div>
			</div>
		</section>
	)
}
