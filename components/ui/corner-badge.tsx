import type { ComponentType } from 'react'
import { cn } from '@/lib/utils'

/** Жёлтый уголок с иконкой. Родитель: relative, overflow-hidden, rounded-3xl и рамка */
export function CornerBadge({
	icon: Icon,
	small = false
}: {
	icon: ComponentType<{ className?: string }>
	small?: boolean
}) {
	return (
		<span
			aria-hidden='true'
			className={cn(
				'absolute top-0 right-0 z-10 grid place-items-center rounded-bl-2xl border-b border-l bg-primary text-primary-foreground',
				small ? 'h-11 w-11' : 'h-15 w-15'
			)}
		>
			<Icon className={small ? 'h-5 w-5' : 'h-7 w-7'} />
		</span>
	)
}
