import localFont from 'next/font/local'

// Шрифты лежат в репозитории (files/), без запросов к Google Fonts ни при сборке, ни у посетителя.
// Вариативные woff2 из google/fonts, подмножества latin + cyrillic (плюс ₽), как было при загрузке с Google.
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

// Заголовки: кириллица у Onest родная, рисовалась вместе с латиницей
export const onestFont = localFont({
	src: [
		{ path: './files/Onest-Variable.woff2', weight: '100 900', style: 'normal' }
	],
	variable: '--font-onest',
	display: 'swap'
})

export const montserrat = localFont({
	src: './files/Montserrat-Variable.woff2',
	weight: '100 900',
	variable: '--font-montserrat',
	display: 'swap'
})

export const montserratAlternates = localFont({
	src: './files/MontserratAlternates-SemiBold.woff2',
	weight: '600',
	variable: '--font-montserrat-alt',
	display: 'swap'
})
