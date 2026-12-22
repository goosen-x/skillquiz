import { OG_SIZE, renderOg } from '@/lib/og/render'
import { PAPER } from '@/lib/quiz/category-ui'

export const alt = 'Блог SkillQuiz'
export const size = OG_SIZE
export const contentType = 'image/png'

export default function Image() {
	return renderOg({
		eyebrow: 'Блог',
		title: 'Статьи о психологии и самопознании',
		subtitle: 'Откуда берутся типы и шкалы и что с ними делать',
		footer: 'Блог SkillQuiz',
		color: PAPER
	})
}
