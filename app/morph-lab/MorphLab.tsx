'use client'

import { type CSSProperties, memo, useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Pause, Play, RotateCcw } from 'lucide-react'
import { HeroPattern } from '@/components/global/HeroPattern'
import { Button } from '@/components/gooseui/button'
import { Slider } from '@/components/gooseui/slider'
import { ToggleGroup, ToggleGroupItem } from '@/components/gooseui/toggle-group'
import { MorphPair, variants } from './MorphPair'
import styles from './MorphLab.module.css'

const words = [
	'тип личности',
	'темперамент',
	'стресс',
	'привязанность',
	'хронотип'
]
const duration = 900
const hold = 1300

const Stage = memo(function Stage({
	from,
	to,
	selected,
	snapshot
}: {
	from: string
	to: string
	selected: string
	snapshot: boolean
}) {
	const all = selected === 'all'
	return (
		<div className={styles.stage} data-mode={all ? 'all' : 'hero'}>
			<HeroPattern />
			{!all && <div className={styles.spiral} aria-hidden />}
			{variants.map(
				(variant, i) =>
					(all || selected === variant.id) && (
						<section key={variant.id} className={styles.row}>
							<h2 className={styles.name}>
								<span>0{i + 1}</span> {variant.title}
								<small>
									{variant.id === 'liquid' ? 'На главной' : 'View Transition'}
								</small>
							</h2>
							<div
								className={`home-heading font-heading ${styles.heading}`}
								aria-hidden
							>
								{!all && <div>Тест на</div>}
								<MorphPair
									from={from}
									to={to}
									variant={variant}
									snapshot={snapshot}
								/>
								{!all && <div>и понятный разбор</div>}
							</div>
						</section>
					)
			)}
		</div>
	)
})

export function MorphLab({ initialVariant }: { initialVariant?: string }) {
	const [selected, setSelected] = useState<string>(
		variants[Number(initialVariant) - 1]?.id ?? 'liquid'
	)
	const [scoped, setScoped] = useState<boolean | undefined>()
	const [playing, setPlaying] = useState(false)
	const [speed, setSpeed] = useState('1')
	const [index, setIndex] = useState(0)
	const [progress, setProgress] = useState(0)
	const elapsed = useRef(-hold)

	function position(ms: number) {
		elapsed.current = ms
		const fraction = Math.max(0, Math.min(1, ms / duration))
		setProgress(fraction)
	}

	useEffect(() => {
		const media = matchMedia('(prefers-reduced-motion: reduce)')
		const sync = () => {
			setPlaying(!media.matches)
			setScoped(!media.matches && 'startViewTransition' in Element.prototype)
		}
		sync()
		media.addEventListener('change', sync)
		return () => media.removeEventListener('change', sync)
	}, [])

	useEffect(() => {
		if (!playing) return
		let frame: number
		let last = performance.now()
		function tick(now: number) {
			const delta = Math.min(80, Math.max(0, now - last))
			last = now
			const next =
				elapsed.current + delta * (elapsed.current < 0 ? 1 : Number(speed))
			if (next >= duration) {
				setIndex(i => (i + 1) % words.length)
				position(-hold)
			} else if (next < 0) {
				elapsed.current = next
			} else {
				position(next)
			}
			frame = requestAnimationFrame(tick)
		}
		frame = requestAnimationFrame(tick)
		return () => cancelAnimationFrame(frame)
	}, [playing, speed])

	function changePair(direction: number) {
		setIndex(i => (i + direction + words.length) % words.length)
		position(playing ? -350 : 0)
	}

	const from = words[index]
	const to = words[(index + 1) % words.length]
	return (
		<>
			<div className={styles.top}>
				<h1 className='text-2xl sm:text-3xl'>Морфинг текста</h1>
				<ToggleGroup
					type='single'
					value={selected}
					onValueChange={setSelected}
					aria-label='Вариант заголовка'
				>
					<ToggleGroupItem value='all'>Все</ToggleGroupItem>
					{variants.map(({ id, title }, i) => (
						<ToggleGroupItem
							key={id}
							value={id}
							aria-label={`Вариант ${i + 1}. ${title}`}
						>
							{i + 1}
						</ToggleGroupItem>
					))}
				</ToggleGroup>
			</div>
			<div className={styles.controls}>
				<div className='flex items-center gap-1'>
					<Button
						size='icon'
						variant='ghost'
						aria-label='Предыдущая пара'
						onClick={() => changePair(-1)}
					>
						<ArrowLeft aria-hidden />
					</Button>
					<Button
						size='icon'
						className='size-10 rounded-full'
						data-corner='round'
						aria-label={playing ? 'Пауза' : 'Воспроизвести'}
						onClick={() => setPlaying(!playing)}
					>
						{playing ? (
							<Pause fill='currentColor' aria-hidden />
						) : (
							<Play fill='currentColor' aria-hidden />
						)}
					</Button>
					<Button
						size='icon'
						variant='ghost'
						aria-label='Следующая пара'
						onClick={() => changePair(1)}
					>
						<ArrowRight aria-hidden />
					</Button>
					<Button
						size='icon'
						variant='ghost'
						aria-label='Повторить переход'
						title='Повторить переход'
						onClick={() => {
							position(0)
							setPlaying(true)
						}}
					>
						<RotateCcw aria-hidden />
					</Button>
				</div>
				<div className={styles.timeline}>
					<span>{from}</span>
					<Slider
						label='Положение перехода'
						value={Math.round(progress * 100)}
						formatValue={v => `${v}%`}
						onValueChange={v => {
							setPlaying(false)
							position((v / 100) * duration)
						}}
					/>
					<span>{to}</span>
				</div>
				<ToggleGroup
					type='single'
					value={speed}
					onValueChange={setSpeed}
					aria-label='Скорость перехода'
				>
					{['0.25', '0.5', '1'].map(rate => (
						<ToggleGroupItem key={rate} value={rate}>
							{rate.replace('.', ',')}×
						</ToggleGroupItem>
					))}
				</ToggleGroup>
			</div>
			{scoped === false && selected !== 'liquid' && (
				<p className='mb-3 text-sm text-muted-foreground'>
					Браузер или настройки движения ограничивают View Transitions. Во всех
					примерах показан №2.
				</p>
			)}
			<div
				data-morphing={(progress > 0 && progress < 1) || undefined}
				style={{ '--progress': progress } as CSSProperties}
			>
				<Stage
					from={from}
					to={to}
					selected={selected}
					snapshot={!!scoped && progress > 0 && progress < 1}
				/>
			</div>
		</>
	)
}
