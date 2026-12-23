import { flushSync } from 'react-dom'

// GooseUI Theme View Transition, вариант fade. Стили общие с переходами страниц.
export function startThemeTransition(apply: () => void) {
	if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) {
		apply()
		return
	}

	const root = document.documentElement
	root.dataset.themeTransition = 'fade'
	const transition = document.startViewTransition(() => flushSync(apply))
	transition.ready.catch(() => {})
	transition.finished.finally(() => {
		if (current === transition) {
			delete root.dataset.themeTransition
			current = undefined
		}
	}).catch(() => {})
	current = transition
}

let current: ViewTransition | undefined
