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
