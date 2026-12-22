import { Banknote, Brain, Briefcase, Clock, Dna, HeartHandshake, Waves, type LucideIcon } from 'lucide-react'
import type { CategoryId } from './categories'

/**
 * Внешний вид раздела: иконка, номер узора (CardPattern) и свой цвет.
 * Жёлтый остаётся за логотипом, первым экраном и главными кнопками. На всех цветах текст чёрный.
 */
export const CATEGORY_UI: Record<CategoryId, { icon: LucideIcon; pattern: number; color: string }> = {
	personality: { icon: Dna, pattern: 3, color: '#C9B6FF' },
	emotions: { icon: Waves, pattern: 0, color: '#9ADCFF' },
	relationships: { icon: HeartHandshake, pattern: 6, color: '#FFB0CF' },
	career: { icon: Briefcase, pattern: 4, color: '#FFBE00' },
	thinking: { icon: Brain, pattern: 1, color: '#9CE6C3' },
	productivity: { icon: Clock, pattern: 5, color: '#FF9E7D' },
	finance: { icon: Banknote, pattern: 2, color: '#CBE56B' }
}

/** Жёлтый со знака: для страниц без раздела */
export const BRAND_YELLOW = '#FFBE00'
/** Светлый фон картинок каталога и блога */
export const PAPER = '#F3F0EA'
