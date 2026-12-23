import Link from 'next/link'
import { FaqAccordion } from '@/components/ui/faq-accordion'
import { formatDescription } from '@/lib/utils'
import { getAllPosts } from '@/lib/api'

interface Props {
	heading: string
	paragraphs: readonly string[]
	faq: readonly { q: string; a: string }[]
	/** Слаги тестов на странице: по ним подбираются статьи блога */
	slugs: string[]
}

/** Текст под карточками каталога: с чего начать, частые вопросы, статьи по теме */
export function CatalogText({ heading, paragraphs, faq, slugs }: Props) {
	const posts = getAllPosts()
		.map(p => ({ p, hits: p.tests.filter(t => slugs.includes(t)).length }))
		.filter(x => x.hits > 0)
		.sort((a, b) => b.hits - a.hits)
		.slice(0, 3)
		.map(x => x.p)
	return (
		<div className='mx-auto mt-14 max-w-3xl space-y-12'>
			<section aria-labelledby='catalog-about'>
				<h2 id='catalog-about' className='text-2xl sm:text-3xl'>
					{heading}
				</h2>
				<div className='mt-4 space-y-4 text-[1.0625rem] leading-relaxed'>
					{paragraphs.map(t => (
						<p key={t}>{t}</p>
					))}
				</div>
			</section>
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
								<Link
									href={`/blog/${p.slug}`}
									className='font-semibold text-ink underline decoration-primary decoration-[3px] underline-offset-4 hover:decoration-ink'
								>
									{p.title}
								</Link>
								<p className='text-sm text-muted-foreground'>{formatDescription(p.excerpt)}</p>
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
