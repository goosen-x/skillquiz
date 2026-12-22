import * as React from 'react'
import { Slot } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'

import { cn } from '@/lib/utils'

const buttonVariants = cva(
	'inline-flex items-center justify-center whitespace-nowrap rounded-xl [corner-shape:squircle] text-sm font-semibold focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 transition-all duration-200 ease-out',
	{
		variants: {
			variant: {
				default:
					'border bg-primary text-primary-foreground hover:-translate-y-0.5 hover:shadow-[0_4px_0_hsl(var(--border))] active:translate-y-0 active:shadow-none',
				destructive:
					'bg-destructive text-destructive-foreground hover:bg-destructive/90 active:scale-[0.98]',
				outline:
					'border border-input bg-card hover:bg-primary/20 active:scale-[0.98]',
				secondary:
					'bg-secondary text-secondary-foreground hover:bg-secondary/80',
				ghost: 'hover:bg-muted hover:text-foreground',
				link: 'text-ink underline-offset-4 hover:underline font-medium'
			},
			size: {
				default: 'h-10 px-5 py-2.5',
				sm: 'h-8 rounded-lg px-3 text-xs',
				lg: 'h-12 rounded-xl px-8 text-base',
				icon: 'h-10 w-10'
			}
		},
		defaultVariants: {
			variant: 'default',
			size: 'default'
		}
	}
)

export interface ButtonProps
	extends
		React.ButtonHTMLAttributes<HTMLButtonElement>,
		VariantProps<typeof buttonVariants> {
	asChild?: boolean
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
	({ className, variant, size, asChild = false, ...props }, ref) => {
		const Comp = asChild ? Slot : 'button'
		return (
			<Comp
				className={cn(buttonVariants({ variant, size, className }))}
				ref={ref}
				{...props}
			/>
		)
	}
)
Button.displayName = 'Button'

export { Button, buttonVariants }
