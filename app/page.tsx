import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowRight, FileDown, Smartphone, Users } from 'lucide-react'
import { HeroSection } from '@/components/home/HeroSection'
import { PopularQuizzes } from '@/components/home/PopularQuizzes'
import { CardPattern } from '@/components/ui/card-pattern'
import { CornerBadge } from '@/components/ui/corner-badge'
import { FaqAccordion } from '@/components/ui/faq-accordion'
import { PostCover } from '@/components/blog/PostCover'
import { JsonLd } from '@/components/seo/JsonLd'
import { getCategoriesWithCounts, getFeaturedCards } from '@/lib/quiz/catalog'
import { getAllPosts } from '@/lib/api'
import { SITE } from '@/lib/site'
import { CATEGORY_UI } from '@/lib/quiz/category-ui'
import { testsLabel } from '@/lib/utils/pluralize'
import { formatDate } from '@/lib/utils'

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

const FEATURES = [
	{
		icon: Smartphone,
		pattern: 0,
		title: 'Один вопрос на экран',
		text: 'Крупные варианты, удобно отвечать с телефона. Прогресс сохраняется, даже если закрыть вкладку.',
		tags: ['Без регистрации', 'Можно вернуться назад']
	},
	{
		icon: Users,
		pattern: 1,
		title: 'Разбор и сравнение',
		text: 'Шкалы на диаграмме, сильные стороны, зоны роста и советы. Видно, как результат выглядит на фоне других.',
		tags: ['Диаграммы', 'Советы']
	},
	{
		icon: FileDown,
		pattern: 4,
		title: 'Результат остаётся у вас',
		text: 'Скачайте разбор в PDF или отправьте ссылкой в Telegram, VK и WhatsApp.',
		tags: ['PDF', 'Своя ссылка']
	}
]

const H2 = 'text-3xl text-balance sm:text-4xl lg:text-5xl'
const MORE =
	'inline-flex items-center gap-2 rounded-xl border border-input bg-card px-5 py-2.5 font-semibold transition-colors [corner-shape:squircle] hover:bg-primary/20 hover:underline hover:decoration-primary hover:decoration-[3px] hover:underline-offset-4'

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

			<section className='container overflow-hidden py-12 sm:py-16' aria-labelledby='popular-title'>
				<div className='mb-8 text-center'>
					<h2 id='popular-title' className={H2}>
						С чего начать
					</h2>
					<p className='mx-auto mt-4 max-w-2xl text-muted-foreground sm:text-lg'>
						Восемь тестов на разные темы: о характере, стрессе, отношениях и деньгах.
					</p>
				</div>
				<PopularQuizzes cards={getFeaturedCards(8)} />
				<div className='mt-8 text-center'>
					<Link href='/tests' className={MORE}>
						Все тесты
						<ArrowRight className='h-4 w-4' aria-hidden='true' />
					</Link>
				</div>
			</section>

			<section className='container py-12 sm:py-16' aria-labelledby='categories-title'>
				<h2 id='categories-title' className={`${H2} text-center`}>
					Темы
				</h2>
				<ul className='mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4'>
					{categories.map(c => {
						const { icon: Icon, color } = CATEGORY_UI[c.id]
						return (
							<li key={c.id}>
								<Link
									href={`/tests/category/${c.id}`}
									className='group flex h-full items-center gap-4 rounded-2xl border bg-card p-4 transition-colors [corner-shape:squircle] hover:bg-primary/20'
								>
									<span
										aria-hidden='true'
										style={{ backgroundColor: color }}
										className='grid h-12 w-12 shrink-0 place-items-center rounded-xl border text-neutral-950 [corner-shape:squircle]'
									>
										<Icon className='h-6 w-6' />
									</span>
									<span>
										<span className='block font-heading leading-tight font-semibold group-hover:underline group-hover:decoration-primary group-hover:decoration-[3px] group-hover:underline-offset-4'>{c.title}</span>
										<span className='mt-1 block text-xs text-muted-foreground'>{testsLabel(c.count)}</span>
									</span>
								</Link>
							</li>
						)
					})}
				</ul>
			</section>

			<section
				className='border-y bg-muted/60 dark:bg-card/50 py-12 sm:py-20'
				aria-labelledby='how-title'
			>
				<div className='container'>
					<h2 id='how-title' className={`${H2} text-center`}>
						Как устроены тесты
					</h2>
					<div className='mt-10 grid gap-6 md:grid-cols-3'>
						{FEATURES.map(f => (
							<div key={f.title} className='group relative flex flex-col overflow-hidden rounded-3xl border bg-card px-6 py-7'>
								<span className='pointer-events-none absolute inset-0 overflow-hidden'>
									<span className='absolute inset-0 text-foreground opacity-[0.03]'>
										<CardPattern variant={f.pattern} uid={`feature-${f.pattern}`} />
									</span>
								</span>
								<CornerBadge icon={f.icon} />
								<h3 className='relative pr-14 text-xl text-balance'>{f.title}</h3>
								<p className='relative mt-3 flex-1 leading-relaxed text-muted-foreground'>{f.text}</p>
								<ul className='relative mt-5 flex flex-wrap gap-x-4 gap-y-2 text-sm text-muted-foreground'>
									{f.tags.map(tag => (
										<li key={tag} className='flex items-center gap-2'>
											<span aria-hidden='true' className='h-1.5 w-1.5 rounded-full bg-success' />
											{tag}
										</li>
									))}
								</ul>
							</div>
						))}
					</div>
				</div>
			</section>

			{posts.length > 0 && (
				<section className='container py-12 sm:py-16' aria-labelledby='blog-title'>
					<h2 id='blog-title' className={`${H2} text-center`}>
						Гайды и статьи
					</h2>
					<div className='mt-10 grid gap-6 md:grid-cols-3'>
						{posts.map(p => (
							<Link
								key={p.slug}
								href={`/blog/${p.slug}`}
								className='group flex flex-col overflow-hidden rounded-3xl border bg-card transition-colors hover:bg-primary/20'
							>
								<PostCover post={p} className='h-44 border-b' />
								<div className='p-6'>
								<time className='text-xs text-muted-foreground' dateTime={p.date}>
									{formatDate(p.date, 'ru-RU')}
								</time>
								<h3 className='mt-2 text-xl leading-snug text-balance group-hover:underline group-hover:decoration-primary group-hover:decoration-[3px] group-hover:underline-offset-4'>{p.title}</h3>
								<p className='mt-3 line-clamp-3 text-sm leading-relaxed text-muted-foreground'>{p.excerpt}</p>
								</div>
							</Link>
						))}
					</div>
					<div className='mt-10 text-center'>
						<Link href='/blog' className={MORE}>
							Все статьи
							<ArrowRight className='h-4 w-4' aria-hidden='true' />
						</Link>
					</div>
				</section>
			)}

			<section className='container max-w-3xl py-12 sm:py-16' aria-labelledby='faq-title'>
				<h2 id='faq-title' className={`${H2} mb-10 text-center`}>
					Частые вопросы
				</h2>
				<FaqAccordion items={FAQ} />
			</section>
		</main>
	)
}
