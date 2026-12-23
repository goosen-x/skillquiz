import { ChevronRight } from 'lucide-react'
import type * as React from 'react'
import { cn } from '@/lib/utils'

// GooseUI Sidebar — группы разделов без оболочки приложения.
export type SidebarGroupProps = Omit<
	React.ComponentProps<'details'>,
	'open'
> & {
	/** Start expanded. Groups are native `<details>`, so they fold without JavaScript */
	defaultOpen?: boolean
}

export function SidebarGroup({
	defaultOpen = true,
	className,
	...props
}: SidebarGroupProps) {
	return (
		<details
			data-slot='gooseui-sidebar-group'
			open={defaultOpen}
			className={cn('relative flex w-full min-w-0 flex-col p-2', className)}
			{...props}
		/>
	)
}

/** The `<summary>` of a group: click, Enter or Space folds it */
export function SidebarGroupLabel({
	className,
	children,
	...props
}: React.ComponentProps<'summary'>) {
	return (
		<summary
			data-slot='gooseui-sidebar-group-label'
			className={cn(
				'flex h-8 shrink-0 cursor-pointer list-none select-none items-center gap-1 rounded-md px-2 text-xs font-medium text-sidebar-foreground/70 outline-hidden focus-visible:ring-2 focus-visible:ring-sidebar-ring',
				className
			)}
			{...props}
		>
			<span className='flex-1 truncate'>{children}</span>
			<ChevronRight
				data-slot='gooseui-sidebar-chevron'
				aria-hidden='true'
				className='size-4 shrink-0'
			/>
		</summary>
	)
}

export function SidebarGroupContent({
	className,
	...props
}: React.ComponentProps<'div'>) {
	return (
		<div
			data-slot='gooseui-sidebar-group-content'
			className={cn('w-full text-sm', className)}
			{...props}
		/>
	)
}
