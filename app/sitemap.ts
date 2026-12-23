import type { MetadataRoute } from 'next'
import { getAllPosts } from '@/lib/api'
import { getAllQuizzes, getCategoriesWithCounts } from '@/lib/quiz/catalog'
import { SITE } from '@/lib/site'

/**
 * Даты lastmod стабильные: меняются только вместе с содержимым, иначе
 * поисковики перестают им доверять. Для тестов и статей
 * это updated или дата публикации, для разделов и статики дата правки текстов.
 */
const STATIC_UPDATED = '2026-11-21'
/** Правка текстов главной, каталога и разделов */
const CATALOG_UPDATED = '2026-12-23'

const quizDate = (q: { published: string; updated?: string }) => q.updated ?? q.published

export default function sitemap(): MetadataRoute.Sitemap {
	const quizzes = getAllQuizzes()
	const posts = getAllPosts()
	const latestQuiz = [CATALOG_UPDATED, ...quizzes.map(quizDate)].sort().at(-1)!
	const latestPost = posts.map(p => p.updated ?? p.date).sort().at(-1) ?? STATIC_UPDATED
	const latestContent = [latestQuiz, latestPost].sort().at(-1)
	const url = (path: string) => `${SITE.url}${path}`

	return [
		{ url: url('/'), lastModified: latestContent, changeFrequency: 'weekly', priority: 1 },
		{ url: url('/sitemap'), lastModified: latestContent, changeFrequency: 'weekly', priority: 0.3 },
		{ url: url('/tests'), lastModified: latestQuiz, changeFrequency: 'weekly', priority: 0.9 },
		...getCategoriesWithCounts().map(c => ({
			url: url(`/tests/category/${c.id}`),
			lastModified: [CATALOG_UPDATED, ...quizzes.filter(q => q.category === c.id).map(quizDate)].sort().at(-1),
			changeFrequency: 'weekly' as const,
			priority: 0.8
		})),
		...quizzes.map(q => ({
			url: url(`/tests/${q.slug}`),
			lastModified: quizDate(q),
			changeFrequency: 'monthly' as const,
			priority: 0.8
		})),
		{ url: url('/blog'), lastModified: latestPost, changeFrequency: 'weekly', priority: 0.7 },
		...posts.map(p => ({
			url: url(`/blog/${p.slug}`),
			lastModified: p.updated ?? p.date,
			changeFrequency: 'monthly' as const,
			priority: 0.6
		})),
		...['/about', '/contact', '/privacy', '/terms'].map(path => ({
			url: url(path),
			lastModified: STATIC_UPDATED,
			changeFrequency: 'yearly' as const,
			priority: 0.3
		}))
	]
}
