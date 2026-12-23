'use client'

import { Moon, Sun } from 'lucide-react'
import { useTheme } from 'next-themes'
import { Button } from '@/components/gooseui/button'
import { ICON_BUTTON, ICON_BUTTON_HOVER } from '@/components/ui/icon-button'
import { cn } from '@/lib/utils'
import { startThemeTransition } from '@/components/gooseui/theme-view-transition'

export default function ThemeToggle() {
	const { setTheme } = useTheme()
	return (
		<Button
			type='button'
			variant='ghost'
			size='icon'
			aria-label='Переключить тему'
			className={cn(ICON_BUTTON, ICON_BUTTON_HOVER)}
			onClick={() => startThemeTransition(() => {
				setTheme(document.documentElement.classList.contains('dark') ? 'light' : 'dark')
			})}
		>
			<Moon className='dark:hidden' aria-hidden />
			<Sun className='hidden dark:block' aria-hidden />
		</Button>
	)
}
