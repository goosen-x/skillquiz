import { OG_SIZE, renderOg } from '@/lib/og/render'
import { getAllQuizzes, getQuiz } from '@/lib/quiz/catalog'
import { CATEGORY_UI } from '@/lib/quiz/category-ui'
import { QUIZ_ICONS } from '@/lib/quiz/quiz-icons'
import { questionsLabel, minutesLabel } from '@/lib/utils/pluralize'

export const alt = 'Тест на SkillQuiz'
export const size = OG_SIZE
export const contentType = 'image/png'

export function generateStaticParams() {
	return getAllQuizzes().map(q => ({ slug: q.slug }))
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
	const { slug } = await params
	const quiz = getQuiz(slug)
	if (!quiz) return renderOg({ eyebrow: 'Тест', title: 'SkillQuiz' })
	return renderOg({
		eyebrow: `Тест · ${minutesLabel(quiz.minutes)} · ${questionsLabel(quiz.questions.length)}`,
		title: quiz.title,
		subtitle: quiz.question,
		icon: QUIZ_ICONS[quiz.slug] ?? CATEGORY_UI[quiz.category].icon,
		color: CATEGORY_UI[quiz.category].color
	})
}
