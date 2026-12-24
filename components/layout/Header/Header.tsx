import Link from 'next/link'
import { AccountLink } from '@/components/account/AccountLink'
import { Logo, Wordmark } from '@/components/global/Logo'
import ThemeToggle from '@/components/global/ThemeToggle'
import { Navigation } from './Navigation'
import { MobileMenu } from './MobileMenu'
import { getCategoriesWithCounts } from '@/lib/quiz/catalog'

export default function Header() {
	const categories = getCategoriesWithCounts().map(c => ({ id: c.id, title: c.title, emoji: c.emoji }))
	return (
		<header
			data-site-header
			className='safe-bleed sticky top-0 z-50'
		>
			{/* Вместо линии снизу фон шапки плавно растворяется: содержимое уходит под неё без резкого края */}
			<div
				aria-hidden='true'
				className='pointer-events-none absolute inset-x-0 top-0 -z-10 h-[calc(100%+1.5rem)] bg-background/90 backdrop-blur-md [mask-image:linear-gradient(to_bottom,black_70%,transparent)]'
			/>
			<div className='container grid h-16 grid-cols-[1fr_auto] items-center gap-1 sm:gap-3 md:grid-cols-[1fr_auto_1fr]'>
				<Link
					href='/'
					className='group flex cursor-pointer items-center justify-self-start gap-1.5 font-wordmark text-lg sm:gap-2.5 sm:text-xl text-foreground'
					aria-label='SkillQuiz, на главную'
				>
					<Logo size={32} className='transition-transform group-hover:rotate-[-6deg]' />
					<Wordmark />
				</Link>
				<Navigation />
				<div className='flex items-center justify-self-end gap-2'>
					<ThemeToggle />
					<AccountLink />
					<MobileMenu categories={categories} />
				</div>
			</div>
		</header>
	)
}
