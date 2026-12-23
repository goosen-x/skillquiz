'use client'

import { Moon, Sun } from 'lucide-react'
import { useTheme } from 'next-themes'
import { Button } from '@/components/gooseui/button'
import { startThemeTransition } from '@/components/gooseui/theme-view-transition'

export default function ThemeToggle() {
	const { setTheme } = useTheme()
	return (
		<Button
			type='button'
			variant='ghost'
			size='icon'
			aria-label='Переключить тему'
			className='size-10 rounded-xl border border-border bg-background/50 text-muted-foreground hover:bg-muted hover:text-foreground dark:hover:bg-muted motion-reduce:transition-none'
			onClick={() => startThemeTransition(() => {
				setTheme(document.documentElement.classList.contains('dark') ? 'light' : 'dark')
			})}
		>
			<Moon className='size-5 dark:hidden' aria-hidden />
			<Sun className='hidden size-5 dark:block' aria-hidden />
		</Button>
	)
}
