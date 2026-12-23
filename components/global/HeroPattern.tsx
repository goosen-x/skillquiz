import { useId } from 'react'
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

export function HeroPattern({
	category,
	slugs = [],
	card = false
}: {
	category?: CategoryId
	slugs?: string[]
	card?: boolean
}) {
	const id = `hero-icons-${category ?? 'all'}-${useId()}`
	const icons = category
		? [
				CATEGORY_UI[category].icon,
				...slugs.map(slug => QUIZ_ICONS[slug] ?? CATEGORY_UI[category].icon)
			]
		: Object.values(CATEGORY_UI).map(ui => ui.icon)

	return (
		<svg
			aria-hidden='true'
			className={
				card
					? 'pointer-events-none absolute inset-0 size-full text-foreground opacity-[0.065] [mask-image:linear-gradient(115deg,#0004_30%,#000_95%)] motion-safe:transition-opacity motion-safe:duration-300 group-hover:opacity-10'
					: 'pointer-events-none absolute inset-0 -z-10 size-full text-neutral-950 opacity-[0.075] [mask-image:linear-gradient(115deg,rgba(0,0,0,0.5),rgba(0,0,0,0.25)_34%,black_80%)] dark:text-white'
			}
		>
			<defs>
				<pattern
					id={id}
					width='384'
					height='168'
					patternUnits='userSpaceOnUse'
					patternTransform={card ? 'scale(0.85)' : undefined}
				>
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
