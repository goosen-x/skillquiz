import type { ComponentType } from 'react'
import { cn } from '@/lib/utils'

/** Цветной уголок с иконкой. Родитель: relative, overflow-hidden, rounded-3xl и рамка */
export function CornerBadge({
	icon: Icon,
	small = false,
	color
}: {
	icon: ComponentType<{ className?: string }>
	small?: boolean
	/** Цвет раздела, по умолчанию жёлтый */
	color?: string
}) {
	return (
		<span
			aria-hidden='true'
			style={color ? { backgroundColor: color } : undefined}
			className={cn(
				'absolute top-0 right-0 z-10 grid place-items-center rounded-bl-3xl border-b border-l bg-primary text-neutral-950',
				small ? 'h-11 w-11' : 'h-15 w-15'
			)}
		>
			<Icon className={small ? 'h-5 w-5' : 'h-7 w-7'} />
		</span>
	)
}
