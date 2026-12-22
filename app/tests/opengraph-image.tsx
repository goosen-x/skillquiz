import { OG_SIZE, renderOg } from '@/lib/og/render'
import { PAPER } from '@/lib/quiz/category-ui'
import { getAllQuizzes } from '@/lib/quiz/catalog'
import { testsLabel } from '@/lib/utils/pluralize'

export const alt = 'Каталог психологических тестов SkillQuiz'
export const size = OG_SIZE
export const contentType = 'image/png'

export default function Image() {
	return renderOg({
		eyebrow: 'Каталог · бесплатно',
		title: 'Все психологические тесты',
		subtitle: `${testsLabel(getAllQuizzes().length)} о личности, эмоциях, отношениях, работе и деньгах`,
		color: PAPER
	})
}
