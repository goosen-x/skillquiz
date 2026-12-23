import {
	type CSSProperties,
	useId,
	useLayoutEffect,
	useRef,
	useState
} from 'react'
import { flushSync } from 'react-dom'
import { StretchMorph } from '@/components/gooseui/stretch-morph'
import { TextMorph } from '@/components/gooseui/text-morph'
import styles from './MorphLab.module.css'

export const variants = [
	{ id: 'wipe', title: 'Шторка' },
	{ id: 'liquid', title: 'Жидкий' },
	{ id: 'letters', title: 'По буквам' },
	{ id: 'drum', title: 'Барабан' },
	{ id: 'spring', title: 'Пружина' },
	{ id: 'view', title: 'Растяжение' }
] as const

type Variant = (typeof variants)[number]
type Words = { from: string; to: string }
type TransitionScope = HTMLSpanElement & {
	startViewTransition: (update: () => void) => ViewTransition
}

// Match repeated letters by occurrence so each snapshot has a unique name.
function Letters({ word }: { word: string }) {
	const counts = new Map<string, number>()
	return Array.from(word, (letter, i) => {
		if (letter === ' ') return ' '
		const n = (counts.get(letter) ?? 0) + 1
		counts.set(letter, n)
		return (
			<span key={i} style={{ viewTransitionName: `glyph-${letter}-${n}` }}>
				{letter}
			</span>
		)
	})
}

function WordSnapshot({ from, to, effect }: Words & { effect: Variant['id'] }) {
	const scope = useRef<TransitionScope>(null)
	const [word, setWord] = useState(from)
	useLayoutEffect(() => {
		const host = scope.current!
		let active = true
		const transition = host.startViewTransition(() => {
			if (active) flushSync(() => setWord(to))
		})
		transition.ready.catch(() => {}) // A new pair can supersede an unfinished capture.
		return () => {
			active = false
			transition.skipTransition()
		}
	}, [to])
	return (
		<span ref={scope} className={`${styles.snapshot} ${styles[effect]}`}>
			{effect === 'letters' ? (
				<Letters word={word} />
			) : (
				<span className={styles.ink}>
					<span className={styles.measure}>{word === from ? to : from}</span>
					<span>{word}</span>
				</span>
			)}
		</span>
	)
}

function Liquid({ from, to }: Words) {
	const id = 'morph-' + useId().replace(/[^a-zA-Z0-9_-]/g, '')
	return (
		<>
			<span
				className={styles.liquid}
				style={{ '--threshold': 'url(#' + id + ')' } as CSSProperties}
			>
				<TextMorph words={[from, to]} duration={0} />
			</span>
			<svg className='absolute' width='0' height='0' aria-hidden>
				<defs>
					<filter
						id={id}
						x='-15%'
						width='130%'
						y='-60%'
						height='220%'
						colorInterpolationFilters='sRGB'
					>
						<feColorMatrix
							type='matrix'
							values='1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 32 -14.3'
						/>
					</filter>
				</defs>
			</svg>
		</>
	)
}

export function MorphPair({
	from,
	to,
	variant,
	snapshot
}: Words & { variant: Variant; snapshot: boolean }) {
	return (
		<span data-effect={variant.id} className={styles.pair}>
			{variant.id === 'view' && snapshot ? (
				<StretchMorph
					key={from}
					words={[from, to]}
					interval={0}
					duration={900}
					scrub
				/>
			) : variant.id !== 'liquid' && snapshot ? (
				<WordSnapshot key={from} from={from} to={to} effect={variant.id} />
			) : (
				<Liquid from={from} to={to} />
			)}
		</span>
	)
}
