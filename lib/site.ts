/** Сборка ветки dev для preview.skillquiz.ru: свои адреса в canonical и ссылках, без Метрики */
export const IS_PREVIEW = process.env.NEXT_PUBLIC_DEPLOY_ENV === 'preview'

/** Общие константы сайта. Всё, что зависит от домена и бренда, берётся отсюда. */
export const SITE = {
	name: 'SkillQuiz',
	url: IS_PREVIEW ? 'https://preview.skillquiz.ru' : 'https://skillquiz.ru',
	domain: 'skillquiz.ru',
	locale: 'ru_RU',
	language: 'ru',
	description:
		'Бесплатные психологические тесты онлайн: личность, эмоции, отношения, карьера, мышление. Подробный разбор результата по шкалам, PDF и сравнение с другими прошедшими.',
	shortDescription: 'Психологические и развивающие тесты с подробным разбором результата',
	/** Почта появится, когда заведём ящик на домене; пока связь через Telegram */
	email: null as string | null,
	author: 'Дмитрий Борисенко',
	telegram: 'https://t.me/gooselabs',
	foundingYear: 2025
} as const

/** Публичный номер счётчика, не секрет: он всё равно виден в HTML */
export const YANDEX_METRIKA_ID = 114488428

/**
 * Блок РСЯ для skillquiz.ru. null: сайт ещё не добавлен в кабинет РСЯ, рекламы нет.
 * Блок с другого сайта сюда ставить нельзя, РСЯ за это блокирует.
 */
export const YANDEX_AD_BLOCK_ID: string | null = null
/**
 * off: рекламных мест нет. on: показываем объявления (NEXT_PUBLIC_ADS=on и есть блок).
 * preview: пустая рамка на месте рекламы, чтобы видеть вёрстку (dev или NEXT_PUBLIC_ADS=preview).
 */
export const ADS_MODE: 'off' | 'on' | 'preview' =
	process.env.NEXT_PUBLIC_ADS === 'on' && YANDEX_AD_BLOCK_ID
		? 'on'
		: process.env.NEXT_PUBLIC_ADS === 'preview' || process.env.NODE_ENV === 'development'
			? 'preview'
			: 'off'

export function absoluteUrl(path = '/'): string {
	if (path.startsWith('http')) return path
	return `${SITE.url}${path.startsWith('/') ? path : `/${path}`}`
}
