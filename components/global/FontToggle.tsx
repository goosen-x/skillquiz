'use client'

import { useEffect, useState } from 'react'
import { Toggle } from '@/components/gooseui/toggle'

export function FontToggle() {
	const [goose, setGoose] = useState(true)
	useEffect(() => {
		setGoose(document.documentElement.dataset.fonts !== 'skillquiz')
	}, [])

	function selectFonts(enabled: boolean) {
		const fonts = enabled ? 'gooselabs' : 'skillquiz'
		document.documentElement.dataset.fonts = fonts
		setGoose(enabled)
		try {
			localStorage.setItem('skillquiz-fonts', fonts)
		} catch {
			// Если хранилище закрыто, выбор действует до перезагрузки.
		}
	}

	return (
		<Toggle
			variant='outline'
			size='lg'
			className='w-10 rounded-xl border-border p-0 lg:w-36'
			aria-label='Шрифты GooseLabs'
			title={goose ? 'Включить шрифты SkillQuiz' : 'Включить шрифты GooseLabs'}
			pressed={goose}
			onPressedChange={selectFonts}
		>
			<span className='font-heading text-lg font-semibold'>Aa</span>
			<span className='hidden lg:inline'>
				{goose ? 'GooseLabs' : 'SkillQuiz'}
			</span>
		</Toggle>
	)
}
