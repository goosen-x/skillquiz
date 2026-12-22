import { Banknote, Brain, Briefcase, Clock, Dna, HeartHandshake, Waves, type LucideIcon } from 'lucide-react'
import type { CategoryId } from './categories'

/** Внешний вид раздела: иконка в уголке карточки, номер узора (CardPattern) */
export const CATEGORY_UI: Record<CategoryId, { icon: LucideIcon; pattern: number }> = {
	personality: { icon: Dna, pattern: 3 },
	emotions: { icon: Waves, pattern: 0 },
	relationships: { icon: HeartHandshake, pattern: 6 },
	career: { icon: Briefcase, pattern: 4 },
	thinking: { icon: Brain, pattern: 1 },
	productivity: { icon: Clock, pattern: 5 },
	finance: { icon: Banknote, pattern: 2 }
}
