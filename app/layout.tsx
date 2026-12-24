import './globals.css'
import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { SiteFooter } from '@/components/layout'
import Header from '@/components/layout/Header/Header'
import { AttributionCapture } from '@/components/analytics/AttributionCapture'
import YandexMetrika from '@/components/analytics/YandexMetrika'
import { ScrollToTop } from '@/components/global/ScrollToTop'
import { Toaster } from '@/components/ui/sonner'
import { ThemeProvider } from '@/components/providers/theme-provider'
import { CookieConsent } from '@/components/global/CookieConsent'
import { ChunkErrorReload } from '@/components/global/ChunkErrorReload'
import { SiteStructuredData } from '@/components/seo/SiteStructuredData'
import {
	interFont,
	onestFont,
	montserrat,
	montserratAlternates
} from '@/lib/fonts/fonts'
import { CATEGORY_UI } from '@/lib/quiz/category-ui'
import { PageTransition } from '@/components/layout/PageTransition'
import { ChromeHeightVar } from '@/components/layout/ChromeHeightVar'
import { SITE } from '@/lib/site'

// Акцент раздела также нужен кнопкам вне main, включая кнопку прокрутки.
const categoryColors = Object.entries(CATEGORY_UI)
	.map(([id, { color }]) => `body:has([data-page-accent="${id}"]) { --color-primary: ${color}; }`)
	.join('\n')

const TITLE = 'SkillQuiz: психологические тесты онлайн с разбором результата'

export const metadata: Metadata = {
	metadataBase: new URL(SITE.url),
	title: {
		default: TITLE,
		template: '%s | SkillQuiz'
	},
	description: SITE.description,
	// В адресе результата закодированы ответы: другим сайтам по ссылке уходит только домен
	referrer: 'strict-origin-when-cross-origin',
	applicationName: SITE.name,
	creator: SITE.author,
	publisher: SITE.name,
	openGraph: {
		type: 'website',
		locale: SITE.locale,
		url: SITE.url,
		siteName: SITE.name,
		title: TITLE,
		description: SITE.description
	},
	twitter: {
		card: 'summary_large_image',
		title: TITLE,
		description: SITE.description
	},
	icons: {
		icon: [
			{ url: '/favicon.ico?v=spiral2', sizes: 'any' },
			{ url: '/favicon.svg?v=spiral2', type: 'image/svg+xml' },
			{ url: '/favicon-32x32.png?v=spiral2', sizes: '32x32', type: 'image/png' },
			{
				url: '/favicon-192x192.png?v=spiral2',
				sizes: '192x192',
				type: 'image/png'
			}
		],
		apple: [{ url: '/favicon-180x180.png?v=spiral2', sizes: '180x180' }]
	},
	alternates: {
		canonical: '/',
		types: { 'application/rss+xml': `${SITE.url}/rss.xml` }
	},
	robots: {
		index: true,
		follow: true,
		googleBot: {
			index: true,
			follow: true,
			'max-image-preview': 'large',
			'max-snippet': -1
		}
	},
	manifest: '/manifest.json',
	formatDetection: { telephone: false },
	other: { 'mobile-web-app-capable': 'yes' }
}

export const viewport: Viewport = {
	width: 'device-width',
	initialScale: 1,
	maximumScale: 5,
	viewportFit: 'cover',
	themeColor: [
		{ media: '(prefers-color-scheme: light)', color: '#fbfaf9' },
		{ media: '(prefers-color-scheme: dark)', color: '#141210' }
	]
}

export default function RootLayout({
	children
}: Readonly<{ children: ReactNode }>) {
	return (
		<html
			lang='ru'
			data-scroll-behavior='smooth'
			className={cn(
				'motion-safe:scroll-smooth scroll-pt-20',
				interFont.variable,
				onestFont.variable,
				montserrat.variable,
				montserratAlternates.variable
			)}
			suppressHydrationWarning
		>
			<head>
				<style>{categoryColors}</style>
			</head>
			<body className='flex min-h-dvh flex-col bg-background font-sans antialiased'>
				<ThemeProvider
					attribute='class'
					defaultTheme='light'
					enableSystem
					disableTransitionOnChange
				>
					<YandexMetrika />
					<AttributionCapture />
					<ChunkErrorReload />
					<Header />
					<ChromeHeightVar />
					<SiteStructuredData />
					<div className='flex-1'>
						<PageTransition>{children}</PageTransition>
					</div>
					<SiteFooter />
					<ScrollToTop />
					<Toaster />
					<CookieConsent />
				</ThemeProvider>
			</body>
		</html>
	)
}
