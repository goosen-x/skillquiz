/**
 * Единый вид маленьких кнопок со стрелкой или значком: карусель, вопросы, «наверх», тема, меню.
 * Белый квадрат со скруглением и чёрной рамкой, при наведении и в раскрытом виде заливка цветом страницы.
 */
export const ICON_BUTTON =
	'grid size-10 shrink-0 cursor-pointer place-items-center rounded-[var(--radius)] border border-border bg-card bg-none text-foreground shadow-none backdrop-blur-none transition-colors duration-200 motion-reduce:transition-none [&_svg]:size-5'

export const ICON_BUTTON_HOVER = 'hover:not-disabled:bg-primary hover:not-disabled:text-primary-foreground'
