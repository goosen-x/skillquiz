export const NAV_ITEMS = [
	{ href: '/tests', label: 'Все тесты', match: (p: string) => p.startsWith('/tests') },
	{ href: '/blog', label: 'Блог', match: (p: string) => p.startsWith('/blog') },
	{ href: '/about', label: 'О проекте', match: (p: string) => p === '/about' },
	{ href: '/contact', label: 'Контакты', match: (p: string) => p === '/contact' }
] as const

/** В шапке это отдельная кнопка, словами пункт есть только в мобильном меню */
export const ACCOUNT_ITEM = { href: '/account', label: 'Личный кабинет', match: (p: string) => p === '/account' } as const
