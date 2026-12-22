import { OG_SIZE, renderOg } from '@/lib/og/render'
import { getAllPosts, getPostBySlug } from '@/lib/api'
import { getQuiz } from '@/lib/quiz/catalog'
import { CATEGORY_UI } from '@/lib/quiz/category-ui'
import { QUIZ_ICONS } from '@/lib/quiz/quiz-icons'

export const alt = 'Статья блога SkillQuiz'
export const size = OG_SIZE
export const contentType = 'image/png'

export function generateStaticParams() {
	return getAllPosts().map(p => ({ slug: p.slug }))
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
	const { slug } = await params
	const post = getPostBySlug(slug)
	const quiz = getQuiz(post?.tests[0] ?? '')
	return renderOg({ eyebrow: 'Блог', title: post?.title ?? 'Блог SkillQuiz', footer: 'Статьи о психологии и самопознании', icon: QUIZ_ICONS[post?.tests[0] ?? ''], color: quiz && CATEGORY_UI[quiz.category].color })
}
