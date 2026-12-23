import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

export function Badge({ className, ...props }: ComponentProps<'span'>) {
	return (
		<span
			data-slot='badge'
			className={cn(
				'inline-flex w-fit shrink-0 items-center justify-center gap-1 whitespace-nowrap rounded-full border border-transparent bg-primary px-2 py-0.5 text-xs font-medium text-primary-foreground [&>svg]:size-3 [&>svg]:shrink-0',
				className
			)}
			{...props}
		/>
	)
}
