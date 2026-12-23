import type { Metadata } from 'next'
import Link from 'next/link'
import { CategoryCarousel } from '@/components/home/CategoryCarousel'
import { CategoryTile } from '@/components/home/CategoryTile'
import { ArrowRight } from 'lucide-react'
import { HeroSection } from '@/components/home/HeroSection'
import { PopularQuizzes } from '@/components/home/PopularQuizzes'
import { HowItWorks } from '@/components/home/HowItWorks'
import { FaqAccordion } from '@/components/ui/faq-accordion'
import { PostCover } from '@/components/blog/PostCover'
import { JsonLd } from '@/components/seo/JsonLd'
import { getCategoriesWithCounts, getFeaturedCards, getQuiz } from '@/lib/quiz/catalog'
import { getAllPosts } from '@/lib/api'
import { SITE } from '@/lib/site'
import { CATEGORY_UI } from '@/lib/quiz/category-ui'
import { CATEGORIES } from '@/lib/quiz/categories'
import { formatDescription } from '@/lib/utils'

const TITLE = 'Психологические тесты онлайн бесплатно с расшифровкой'
const DESCRIPTION =
	'Тесты на тип личности, темперамент, стресс, отношения и карьеру. Бесплатно и без регистрации: подробный разбор по шкалам, PDF и сравнение с другими.'

export const metadata: Metadata = {
	title: { absolute: `${TITLE} | SkillQuiz` },
	description: DESCRIPTION,
	alternates: { canonical: '/' },
	openGraph: { url: SITE.url, title: TITLE, description: DESCRIPTION }
}

const FAQ = [
	{
		q: 'Тесты правда бесплатные?',
		a: 'Да. Все тесты, разбор результата, PDF и ссылка на результат бесплатны и не требуют регистрации. Сайт живёт за счёт рекламы, а не платных расшифровок.'
	},
	{
		q: 'Насколько точны результаты?',
		a: 'Это опросники для самопознания. Часть построена по мотивам известных моделей (Большая пятёрка, теория привязанности, стили конфликта Томаса-Килманна), но это не клиническая диагностика, и диагноз по ним не ставят. Для точной оценки состояния нужен специалист.'
	},
	{
		q: 'Что происходит с моими ответами?',
		a: 'Ответы не привязаны к имени, почте или телефону. Для сравнения с другими мы сохраняем только тест, баллы по шкалам и время прохождения. Подробности в политике конфиденциальности.'
	},
	{
		q: 'Можно ли пройти тест с телефона?',
		a: 'Да, сайт сделан в первую очередь для телефона: один вопрос на экран, крупные варианты ответа. Прогресс сохраняется, поэтому тест можно закрыть и продолжить позже с того же вопроса.'
	},
	{
		q: 'Как поделиться результатом?',
		a: 'У каждого результата своя ссылка. Её можно отправить в Telegram, VK или WhatsApp или просто скопировать. Ещё результат можно скачать в PDF.'
	}
]

const H2 = 'text-3xl text-balance sm:text-4xl lg:text-5xl'
const HEAD = 'mb-8 flex flex-wrap items-end justify-between gap-x-8 gap-y-5'
const MORE =
	'control-hover inline-flex w-fit cursor-pointer items-center gap-2 rounded-[var(--radius)] border border-input bg-card px-5 py-2.5 font-semibold'

export default function HomePage() {
	const categories = getCategoriesWithCounts()
	const posts = getAllPosts().slice(0, 3)

	return (
		<main>
			<JsonLd
				data={{
					'@context': 'https://schema.org',
					'@type': 'FAQPage',
					mainEntity: FAQ.map(f => ({
						'@type': 'Question',
						name: f.q,
						acceptedAnswer: { '@type': 'Answer', text: f.a }
					}))
				}}
			/>
			<HeroSection />

			<section className='container pt-10 sm:pt-12' aria-labelledby='categories-title'>
				<h2 id='categories-title' className={`${H2} pr-24 max-sm:text-2xl`}>
					Тесты по темам
				</h2>
				<CategoryCarousel
					tiles={categories.map(({ id, short }) => (
						<CategoryTile
							key={id}
							href={`/tests/category/${id}`}
							label={short}
							color={CATEGORY_UI[id].color}
							figure={CATEGORY_UI[id].figure}
						/>
					))}
				/>
			</section>

			<section className='container py-12 sm:py-16' aria-labelledby='popular-title'>
				<div className={HEAD}>
					<div>
						<h2 id='popular-title' className={H2}>
							С чего начать
						</h2>
						<p className='mt-3 text-muted-foreground sm:text-lg'>
							Шесть тестов на разные темы: о характере, стрессе и отношениях
						</p>
					</div>
					<Link href='/tests' className={MORE}>
						Все тесты
						<ArrowRight className='h-4 w-4' aria-hidden='true' />
					</Link>
				</div>
				<PopularQuizzes cards={getFeaturedCards(6)} />
			</section>

			<section className='container py-12 sm:py-16' aria-labelledby='how-title'>
				<h2 id='how-title' className={`${H2} mb-8`}>
					Как устроены тесты
				</h2>
				<HowItWorks />
			</section>

			{posts.length > 0 && (
				<section className='container py-12 sm:py-16' aria-labelledby='blog-title'>
					<div className={HEAD}>
						<h2 id='blog-title' className={H2}>
							Гайды и статьи
						</h2>
						<Link href='/blog' className={MORE}>
							Все статьи
							<ArrowRight className='h-4 w-4' aria-hidden='true' />
						</Link>
					</div>
					<div className='grid gap-6 md:grid-cols-3'>
						{posts.map(p => {
							const category = getQuiz(p.tests[0] ?? '')?.category
							return (
								<Link
									key={p.slug}
									href={`/blog/${p.slug}`}
									className='group flex cursor-pointer flex-col overflow-hidden rounded-3xl border bg-card transition-colors hover:bg-primary/20'
								>
									<PostCover
										src={p.coverImage}
										className='border-b'
										date={p.date}
										category={category && {
											label: CATEGORIES[category].short,
											color: CATEGORY_UI[category].color
										}}
									/>
									<div className='p-6'>
										<h3 className='text-xl leading-snug text-balance group-hover:underline group-hover:decoration-primary group-hover:decoration-[0.1875rem] group-hover:underline-offset-4'>{p.title}</h3>
										<p className='mt-3 line-clamp-3 text-sm leading-relaxed text-muted-foreground'>{formatDescription(p.excerpt)}</p>
									</div>
								</Link>
							)
						})}
					</div>
				</section>
			)}

			<section
				className='container grid gap-8 py-12 sm:py-16 lg:grid-cols-[1fr_1.7fr] lg:gap-14'
				aria-labelledby='faq-title'
			>
				<div className='lg:sticky lg:top-28 lg:self-start'>
					<h2 id='faq-title' className={H2}>
						Частые вопросы
					</h2>
					<p className='mt-4 mb-6 max-w-sm text-muted-foreground sm:text-lg'>
						Не нашли ответ? Напишите, разберёмся
					</p>
					<Link href='/contact' className={MORE}>
						Задать вопрос
						<ArrowRight className='h-4 w-4' aria-hidden='true' />
					</Link>
				</div>
				<FaqAccordion items={FAQ} />
			</section>
		</main>
	)
}
