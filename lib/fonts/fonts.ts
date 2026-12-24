import localFont from 'next/font/local'

// Шрифты лежат в репозитории (files/), без запросов к Google Fonts ни при сборке, ни у посетителя.
// Вариативные woff2 из google/fonts. Montserrat и Onest урезаны (scripts/subset-fonts.sh): русские и латинские буквы,
// знаки и только те начертания, что есть на сайте. Полные файлы весили 273 КБ на каждой странице, эти 75 КБ.
// Лицензии: files/licenses/

// Текст интерфейса и вопросов
export const interFont = localFont({
	src: [
		{ path: './files/Inter-Variable.woff2', weight: '100 900', style: 'normal' }
	],
	variable: '--font-inter',
	preload: false,
	display: 'swap'
})

// Только название сайта в шапке и подвале (font-wordmark): в файле S, Q и строчная латиница
export const onestFont = localFont({
	src: './files/Onest-Wordmark.woff2',
	weight: '700',
	variable: '--font-onest',
	display: 'swap'
})

export const montserrat = localFont({
	src: './files/Montserrat-Variable.woff2',
	weight: '400 700',
	variable: '--font-montserrat',
	display: 'swap'
})

export const montserratAlternates = localFont({
	src: './files/MontserratAlternates-SemiBold.woff2',
	weight: '600',
	variable: '--font-montserrat-alt',
	display: 'swap'
})
