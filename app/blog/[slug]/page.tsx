import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getAllPosts, getPostBySlug } from '@/lib/api'
import markdownToHtml from '@/lib/helpers/markdownToHtml'
import { TocScrollspy } from '@/components/gooseui/toc-scrollspy'
import { PostTestsCard } from '@/components/blog/PostTestsCard'
import { PostCover } from '@/components/blog/PostCover'
import { Breadcrumbs } from '@/components/seo/Breadcrumbs'
import { JsonLd } from '@/components/seo/JsonLd'
import { QuizCard } from '@/components/quiz/QuizCard'
import { AdSection } from '@/components/ads'
import { getQuiz, toCard } from '@/lib/quiz/catalog'
import { ADS_MODE, SITE } from '@/lib/site'
import { cn, formatDate, formatDescription } from '@/lib/utils'
import { readingMinutes } from '@/lib/utils/reading'
import styles from '@/components/blog/markdown.module.css'

type Props = { params: Promise<{ slug: string }> }

export const dynamicParams = false

export function generateStaticParams() {
	return getAllPosts().map(p => ({ slug: p.slug }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
	const { slug } = await params
	const post = getPostBySlug(slug)
	if (!post) return {}
	const url = `${SITE.url}/blog/${post.slug}`
	return {
		title: post.title,
		description: post.excerpt,
		alternates: { canonical: `/blog/${post.slug}` },
		authors: [{ name: post.author.name }],
		openGraph: {
			type: 'article',
			url,
			title: post.title,
			description: post.excerpt,
			publishedTime: post.date,
			modifiedTime: post.updated ?? post.date,
			images: [
				{
					url: `/blog/${post.slug}/opengraph-image`,
					width: 1200,
					height: 630,
					alt: post.title
				}
			]
		},
		twitter: {
			card: 'summary_large_image',
			title: post.title,
			description: post.excerpt
		}
	}
}

export default async function PostPage({ params }: Props) {
	const { slug } = await params
	const post = getPostBySlug(slug)
	if (!post) notFound()

	const { html, headings } = markdownToHtml(post.content)
	const url = `${SITE.url}/blog/${post.slug}`
	const tests = post.tests
		.map(getQuiz)
		.filter(q => q !== undefined)
		.map(toCard)
	const others = getAllPosts()
		.filter(p => p.slug !== post.slug)
		.slice(0, 3)

	return (
		<main>
			<JsonLd
				data={{
					'@context': 'https://schema.org',
					'@type': 'BlogPosting',
					headline: post.title,
					description: post.excerpt,
					image: post.coverImage
						? SITE.url + post.coverImage
						: url + '/opengraph-image',
					datePublished: post.date,
					dateModified: post.updated ?? post.date,
					author: {
						'@type': 'Organization',
						name: post.author.name,
						url: SITE.url
					},
					publisher: { '@id': `${SITE.url}#organization` },
					mainEntityOfPage: { '@type': 'WebPage', '@id': url },
					inLanguage: 'ru'
				}}
			/>
			<Breadcrumbs
				items={[
					{ name: 'Главная', url: '/' },
					{ name: 'Блог', url: '/blog' },
					{ name: post.title, url: `/blog/${post.slug}` }
				]}
			/>
			<article className='container pb-10'>
				<PostCover
					src={post.coverImage}
					first
					sizes='(min-width: 90rem) 86rem, 100vw'
					className='rounded-3xl border sm:aspect-[2/1] lg:aspect-[5/2]'
				/>
				<header className='mt-6 lg:mt-8'>
					<h1 className='text-3xl leading-[1.1] text-balance sm:text-5xl lg:text-6xl'>
						{post.title}
					</h1>
					<div className='mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground sm:text-sm'>
						<span>{post.author.name}</span>
						<span aria-hidden='true'>·</span>
						<time dateTime={post.date}>{formatDate(post.date, 'ru-RU')}</time>
						<span aria-hidden='true'>·</span>
						<span>{readingMinutes(post.content)} мин чтения</span>
					</div>
					<p className='mt-4 text-lg leading-snug text-pretty text-muted-foreground sm:text-xl'>
						{formatDescription(post.excerpt)}
					</p>
				</header>
				<div
					className={cn(
						'mt-8 grid gap-8 lg:grid-cols-[minmax(14rem,1fr)_minmax(0,2.6fr)] xl:mt-12 xl:gap-10',
						ADS_MODE === 'off'
							? 'mx-auto max-w-[69rem]'
							: 'xl:grid-cols-[minmax(14rem,1fr)_minmax(0,2.6fr)_18.75rem]'
					)}
				>
					<aside className='mx-auto w-full min-w-0 max-w-3xl self-start space-y-6 lg:sticky lg:top-[calc(var(--chrome-h,4rem)+1.5rem)] lg:max-h-[calc(100dvh-var(--chrome-h,4rem)-3rem)] lg:overflow-y-auto [scrollbar-width:thin]'>
						{headings.length > 0 && (
							<TocScrollspy
								items={headings}
								labels={{ nav: 'Оглавление', title: 'Оглавление' }}
								offset={88}
								sticky={false}
								className='rounded-3xl border bg-card p-5 [&>p]:font-heading [&>p]:text-lg [&>p]:font-bold'
								listClassName='[&_a]:py-1 [&_a]:text-sm [&_a[aria-current]]:underline [&_a[aria-current]]:decoration-primary [&_a[aria-current]]:decoration-2 [&_a[aria-current]]:underline-offset-4'
							/>
						)}
						{tests.length > 0 && (
							<div className='hidden lg:block'>
								<PostTestsCard tests={tests} />
							</div>
						)}
					</aside>
					<div className='mx-auto w-full max-w-3xl min-w-0'>
						<div
							className={styles.markdown}
							dangerouslySetInnerHTML={{ __html: html }}
						/>
						<AdSection place='article-inline' />
					</div>
					{ADS_MODE !== 'off' && (
						<aside
							aria-label='Реклама'
							className='hidden xl:block'
							data-no-print
						>
							<div className='sticky top-[calc(var(--chrome-h,4rem)+1.5rem)]'>
								<AdSection place='article-sidebar' />
							</div>
						</aside>
					)}
				</div>
			</article>

			{tests.length > 0 && (
				<section
					className='container pb-10 lg:hidden'
					aria-labelledby='post-tests'
				>
					<h2 id='post-tests' className='text-2xl'>
						Тесты из статьи
					</h2>
					<div className='mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4'>
						{tests.map(t => (
							<QuizCard key={t.slug} quiz={t} />
						))}
					</div>
				</section>
			)}

			{others.length > 0 && (
				<section className='container pb-10' aria-labelledby='post-more'>
					<h2 id='post-more' className='text-2xl'>
						Ещё статьи
					</h2>
					<ul className='mt-4 space-y-3'>
						{others.map(p => (
							<li key={p.slug}>
								<Link
									href={`/blog/${p.slug}`}
									className='font-semibold text-ink underline decoration-primary decoration-[3px] underline-offset-4 hover:decoration-ink'
								>
									{p.title}
								</Link>
							</li>
						))}
					</ul>
				</section>
			)}
		</main>
	)
}
