'use client'

import { ViewTransition, type ReactNode } from 'react'
import { usePathname } from 'next/navigation'

/**
 * Каталог с разделами считается одной страницей: у его шапки свои переходы.
 * Тест и его результат тоже: меню и реклама по бокам там не должны мигать.
 */
function pageKey(pathname: string) {
	if (pathname === '/tests' || pathname.startsWith('/tests/category/')) return '/tests'
	return pathname.replace(/\/result\/.*$/, '')
}

/** Плавная смена страниц. Без поддержки в браузере страница меняется сразу, как обычно */
export function PageTransition({ children }: { children: ReactNode }) {
	return (
		<ViewTransition key={pageKey(usePathname())} enter='page' exit='page' default='none'>
			{/* Обёртка одна на страницу: иначе каждый блок верхнего уровня двигался бы отдельно */}
			<div>{children}</div>
		</ViewTransition>
	)
}
