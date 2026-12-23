import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
	return twMerge(clsx(inputs))
}

/** В коротких описаниях интерфейса опускаем финальную точку, сохраняя многоточия. */
export function formatDescription(value: string): string {
	return value.trimEnd().replace(/([^.])\.$/, '$1')
}

export function formatDate(date: string, locale: string): string {
	const dateObj = new Date(date)
	return dateObj.toLocaleDateString(locale, {
		year: 'numeric',
		month: 'long',
		day: 'numeric'
	})
}
