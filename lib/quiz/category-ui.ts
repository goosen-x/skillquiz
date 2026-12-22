import { Banknote, Brain, Briefcase, Clock, Dna, HeartHandshake, Waves, type LucideIcon } from 'lucide-react'
import type { CategoryId } from './categories'

/** Внешний вид раздела: иконка и градиент уголка карточки, номер узора (CardPattern) */
export const CATEGORY_UI: Record<CategoryId, { icon: LucideIcon; gradient: string; pattern: number }> = {
	personality: { icon: Dna, gradient: 'from-violet-500 to-indigo-600', pattern: 3 },
	emotions: { icon: Waves, gradient: 'from-sky-500 to-blue-600', pattern: 0 },
	relationships: { icon: HeartHandshake, gradient: 'from-rose-500 to-pink-600', pattern: 6 },
	career: { icon: Briefcase, gradient: 'from-amber-500 to-orange-600', pattern: 4 },
	thinking: { icon: Brain, gradient: 'from-emerald-500 to-teal-600', pattern: 1 },
	productivity: { icon: Clock, gradient: 'from-orange-500 to-red-500', pattern: 5 },
	finance: { icon: Banknote, gradient: 'from-teal-500 to-cyan-600', pattern: 2 }
}
