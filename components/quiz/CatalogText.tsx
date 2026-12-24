import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { FaqAccordion } from '@/components/ui/faq-accordion'
import { formatDescription } from '@/lib/utils'
import { getAllPosts } from '@/lib/api'
import { getQuiz } from '@/lib/quiz/catalog'
import { CATEGORIES, type CategoryId } from '@/lib/quiz/categories'
import { CATEGORY_UI } from '@/lib/quiz/category-ui'
import { QUIZ_ICONS } from '@/lib/quiz/quiz-icons'

export interface CatalogSection {
	heading: string
	/** Абзацы. Ссылка внутри текста: [слова](/tests/slug) */
	paragraphs: readonly string[]
}

interface Props extends CatalogSection {
	faq: readonly { q: string; a: string }[]
	/** Слаги тестов на странице: по ним подбираются статьи блога */
	slugs: string[]
	/** Подбор теста по ситуации */
	choose?: { heading: string; items: readonly { when: string; slug: string }[] }
	sections?: readonly CatalogSection[]
	/** Соседние разделы и повод туда зайти */
	next?: readonly { category: CategoryId; text: string }[]
}

const LINK =
	'font-semibold text-ink underline decoration-primary decoration-[3px] underline-offset-4 hover:decoration-ink'

function RichText({ text }: { text: string }) {
	return text.split(/(\[[^\]]+\]\([^)]+\))/).map((part, i) => {
		const link = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(part)
		return link ? (
			<Link key={i} href={link[2]} className={LINK}>
				{link[1]}
			</Link>
		) : (
			part
		)
	})
}

function TextSection({ id, heading, paragraphs }: CatalogSection & { id: string }) {
	return (
		<section aria-labelledby={id}>
			<h2 id={id} className='text-2xl sm:text-3xl'>
				{heading}
			</h2>
			<div className='mt-4 space-y-4 text-[1.0625rem] leading-relaxed'>
				{paragraphs.map(t => (
					<p key={t}>
						<RichText text={t} />
					</p>
				))}
			</div>
		</section>
	)
}

/** Текст под карточками каталога: с чего начать, подбор по ситуации, вопросы, статьи и соседние разделы */
export function CatalogText({ heading, paragraphs, faq, slugs, choose, sections = [], next }: Props) {
	const posts = getAllPosts()
		.map(p => ({ p, hits: p.tests.filter(t => slugs.includes(t)).length }))
		.filter(x => x.hits > 0)
		.sort((a, b) => b.hits - a.hits)
		.slice(0, 3)
		.map(x => x.p)
	return (
		<div className='mx-auto mt-14 max-w-3xl space-y-12'>
			<TextSection id='catalog-about' heading={heading} paragraphs={paragraphs} />
			{choose && (
				<section aria-labelledby='catalog-choose'>
					<h2 id='catalog-choose' className='text-2xl sm:text-3xl'>
						{choose.heading}
					</h2>
					<ul className='mt-5 overflow-hidden rounded-3xl border bg-card'>
						{choose.items.map(({ when, slug }) => {
							const quiz = getQuiz(slug)
							if (!quiz) return null
							const { icon, color } = CATEGORY_UI[quiz.category]
							const Icon = QUIZ_ICONS[slug] ?? icon
							return (
								<li key={slug} className='not-last:border-b'>
									<Link
										href={`/tests/${slug}`}
										prefetch={false}
										className='control-hover flex items-center gap-4 px-4 py-3.5 -outline-offset-4 sm:px-5'
									>
										<span
											className='grid size-10 shrink-0 place-items-center rounded-xl border border-neutral-950 text-neutral-950'
											style={{ backgroundColor: color }}
										>
											<Icon className='size-5' aria-hidden='true' />
										</span>
										<span className='min-w-0'>
											<span className='block leading-snug'>{when}</span>
											<span className='mt-0.5 block text-sm font-semibold'>{quiz.title}</span>
										</span>
										<ArrowRight className='ml-auto size-5 shrink-0' aria-hidden='true' />
									</Link>
								</li>
							)
						})}
					</ul>
				</section>
			)}
			{sections.map((s, i) => (
				<TextSection key={s.heading} id={`catalog-section-${i + 1}`} {...s} />
			))}
			<section aria-labelledby='catalog-faq'>
				<h2 id='catalog-faq' className='text-2xl sm:text-3xl'>
					Частые вопросы
				</h2>
				<div className='mt-5'>
					<FaqAccordion items={faq} />
				</div>
			</section>
			{posts.length > 0 && (
				<section aria-labelledby='catalog-posts'>
					<h2 id='catalog-posts' className='text-2xl'>
						Почитать по теме
					</h2>
					<ul className='mt-4 space-y-3'>
						{posts.map(p => (
							<li key={p.slug}>
								<Link href={`/blog/${p.slug}`} className={LINK}>
									{p.title}
								</Link>
								<p className='text-sm text-muted-foreground'>{formatDescription(p.excerpt)}</p>
							</li>
						))}
					</ul>
				</section>
			)}
			{next && (
				<section aria-labelledby='catalog-next'>
					<h2 id='catalog-next' className='text-2xl'>
						Что посмотреть дальше
					</h2>
					<ul className='mt-4 space-y-3 leading-relaxed'>
						{next.map(({ category, text }) => (
							<li key={category}>
								<Link href={`/tests/category/${category}`} className={LINK}>
									{CATEGORIES[category].title}
								</Link>
								<p className='mt-1 text-muted-foreground'>
									<RichText text={text} />
								</p>
							</li>
						))}
					</ul>
				</section>
			)}
		</div>
	)
}

/** Разметка FAQPage для тех же вопросов */
export function faqJsonLd(faq: readonly { q: string; a: string }[]) {
	return {
		'@context': 'https://schema.org',
		'@type': 'FAQPage',
		mainEntity: faq.map(f => ({
			'@type': 'Question',
			name: f.q,
			acceptedAnswer: { '@type': 'Answer', text: f.a }
		}))
	}
}
