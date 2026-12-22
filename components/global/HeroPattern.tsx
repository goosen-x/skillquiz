import { getCardsByCategory } from '@/lib/quiz/catalog'
import type { CategoryId } from '@/lib/quiz/categories'
import { CATEGORY_UI } from '@/lib/quiz/category-ui'
import { QUIZ_ICONS } from '@/lib/quiz/quiz-icons'

// Центр, наклон и размер каждого значка в повторяющейся плитке.
const marks = [
	[40, 35, -18, 30],
	[132, 47, 14, 26],
	[235, 32, -12, 32],
	[316, 44, 18, 28],
	[88, 123, 16, 32],
	[180, 130, -22, 28],
	[266, 116, 10, 26],
	[354, 134, -14, 30]
]

export function HeroPattern({ category }: { category?: CategoryId }) {
	const id = `hero-icons-${category ?? 'all'}`
	const icons = category
		? [
				CATEGORY_UI[category].icon,
				...getCardsByCategory(category).map(
					q => QUIZ_ICONS[q.slug] ?? CATEGORY_UI[category].icon
				)
			]
		: Object.values(CATEGORY_UI).map(ui => ui.icon)

	return (
		<svg
			aria-hidden='true'
			className='pointer-events-none absolute inset-0 -z-10 size-full text-neutral-950 opacity-[0.075] [mask-image:linear-gradient(115deg,rgba(0,0,0,0.5),rgba(0,0,0,0.25)_34%,black_80%)] dark:text-white'
		>
			<defs>
				<pattern id={id} width='384' height='168' patternUnits='userSpaceOnUse'>
					{marks.map(([x, y, angle, size], i) => {
						const Icon = icons[i % icons.length]
						return (
							<g key={x} transform={`translate(${x} ${y}) rotate(${angle})`}>
								<Icon
									x={-size / 2}
									y={-size / 2}
									size={size}
									strokeWidth={1.6}
								/>
							</g>
						)
					})}
				</pattern>
			</defs>
			<rect width='100%' height='100%' fill={`url(#${id})`} />
		</svg>
	)
}
