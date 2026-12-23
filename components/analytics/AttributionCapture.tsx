'use client'

import { usePathname } from 'next/navigation'
import { useEffect } from 'react'
import { captureAttribution } from '@/lib/leads/attribution'

/** Запоминает, откуда пришёл человек: источник уходит вместе с заявкой */
export function AttributionCapture() {
	const pathname = usePathname()
	useEffect(() => captureAttribution(), [pathname])
	return null
}
