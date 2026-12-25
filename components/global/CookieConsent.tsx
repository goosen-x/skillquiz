'use client'

import { useState, useEffect } from 'react'
import { Cookie, X } from 'lucide-react'
import { Button } from '@/components/ui/button'

export function CookieConsent() {
	const [isVisible, setIsVisible] = useState(false)

	useEffect(() => {
		// Check if user has already accepted cookies
		const hasAcceptedCookies = localStorage.getItem('cookieConsent')
		if (!hasAcceptedCookies) {
			// Show after a small delay for better UX
			const timer = setTimeout(() => setIsVisible(true), 1000)
			return () => clearTimeout(timer)
		}
	}, [])

	const handleAccept = () => {
		localStorage.setItem('cookieConsent', 'accepted')
		setIsVisible(false)
	}

	const handleDecline = () => {
		localStorage.setItem('cookieConsent', 'declined')
		setIsVisible(false)
	}

	if (!isVisible) return null

	// Баннер выезжает обычной CSS-анимацией, без framer-motion: у чистого
	// профиля (а PageSpeed всегда приходит именно таким) он всплывает через
	// секунду после гидратации, и тащить ради него в стартовый бандл
	// анимационную библиотеку с пружиной незачем.
	return (
		// z-40, а не z-50: у модалок Radix тот же z-50, но портал вставляется в
		// конец body и выигрывает по порядку в DOM. Баннер ложился поверх
		// шторки поиска на мобильном, закрывая нижнюю треть результатов, и при
		// этом сам не нажимался — Radix глушит pointer-events на body
		<div data-cookie-consent className='animate-fade-in fixed right-0 bottom-0 left-0 z-40 p-4 compact:pt-0 pr-[calc(1rem+var(--safe-r))] pb-[calc(1rem+var(--safe-b))] pl-[calc(1rem+var(--safe-l))]'>
			<div className='mx-auto max-w-2xl'>
				<div className='relative rounded-xl bg-card/95 backdrop-blur-md border shadow-lg p-4 sm:p-5 compact:p-2.5'>
					<button
						onClick={handleDecline}
						className='control-hover absolute top-3 right-3 cursor-pointer rounded-full p-1.5 compact:top-1/2 compact:right-1 compact:-translate-y-1/2 compact:p-2.5'
						aria-label='Закрыть'
					>
						<X className='h-4 w-4' />
					</button>

					<div className='flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4 sm:pr-10 compact:flex-row compact:items-center compact:gap-2 compact:pr-8'>
						<div className='flex-shrink-0 hidden sm:block compact:hidden'>
							<div className='w-10 h-10 rounded-full border border-neutral-950 bg-primary flex items-center justify-center'>
								<Cookie className='h-5 w-5 text-primary-foreground' />
							</div>
						</div>

						<div className='flex-1'>
							<p className='text-sm text-foreground compact:text-xs compact:leading-tight'>
								Мы используем файлы cookie для улучшения вашего опыта.
								Продолжая, вы соглашаетесь с их использованием.
							</p>
						</div>

						<Button
							onClick={handleAccept}
							size='sm'
							className='flex-shrink-0'
						>
							Принять
						</Button>
					</div>
				</div>
			</div>
		</div>
	)
}
