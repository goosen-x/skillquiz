'use client'

import {
	type CSSProperties,
	useEffect,
	useRef,
	useState,
	useSyncExternalStore
} from 'react'
import { flushSync } from 'react-dom'
import { cn } from '@/lib/utils'
import { TextMorph } from './text-morph'
import styles from './stretch-morph.module.css'

type Scope = HTMLSpanElement & {
	startViewTransition: (update: () => void) => ViewTransition
}

const motion = '(prefers-reduced-motion: no-preference)'
function subscribe(onChange: () => void) {
	const media = matchMedia(motion)
	media.addEventListener('change', onChange)
	return () => media.removeEventListener('change', onChange)
}
const supported = () =>
	'startViewTransition' in Element.prototype && matchMedia(motion).matches
const server = () => false

type Props = {
	words: readonly string[]
	interval: number
	duration: number
	className?: string
	/** Capture one pair and seek with the parent timeline's --progress. */
	scrub?: boolean
}

export function StretchMorph({
	words,
	interval,
	duration,
	className,
	scrub = false
}: Props) {
	const enabled = useSyncExternalStore(subscribe, supported, server)
	const scope = useRef<Scope>(null)
	const [index, setIndex] = useState(0)

	useEffect(() => {
		const host = scope.current
		if (!host || !enabled || words.length < 2) return
		let active = true
		let timer: ReturnType<typeof setTimeout>
		let transition: ViewTransition | undefined
		const advance = () => {
			transition = host.startViewTransition(() => {
				if (active) flushSync(() => setIndex(i => (i + 1) % words.length))
			})
			transition.ready.catch(() => {}) // A resize or another transition can cancel capture.
			transition.finished.then(() => {
				if (active && !scrub) timer = setTimeout(advance, interval)
			})
		}
		if (scrub) advance()
		else timer = setTimeout(advance, interval)
		return () => {
			active = false
			clearTimeout(timer)
			transition?.skipTransition()
		}
	}, [enabled, interval, words.length, scrub])

	return (
		<span className={cn(styles.line, className)}>
			{enabled ? (
				<span
					ref={scope}
					className={styles.scope}
					data-slot='text-morph'
					data-variant='stretch'
					data-scrub={scrub || undefined}
					style={{ '--stretch-duration': duration + 'ms' } as CSSProperties}
				>
					<span className={styles.word}>{words[index] ?? words[0]}</span>
				</span>
			) : (
				<TextMorph
					words={words}
					variant='liquid'
					duration={duration}
					interval={interval}
					className={styles.fallback}
				/>
			)}
		</span>
	)
}
