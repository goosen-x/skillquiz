'use client'

import Image from 'next/image'
import { useEffect, useRef, useState } from 'react'
import { Play, RotateCcw } from 'lucide-react'
import { Button } from '@/components/gooseui/button'
import { ToggleGroup, ToggleGroupItem } from '@/components/gooseui/toggle-group'
import { createPlayer, size, variants, type Sheet } from './motion'

export type Choice = { label: string; figure: string; color: string }

export function HoverLab({ choices }: { choices: Choice[] }) {
	const [selected, select] = useState(choices[0].figure)
	const choice = choices.find(c => c.figure === selected)!
	return (
		<main className='container py-10'>
			<h1 className='text-3xl sm:text-5xl'>Анимация категорий</h1>
			<p className='mt-4 text-muted-foreground'>
				Наведите курсор на фигуру и отведите его. На телефоне коснитесь
				карточки.
			</p>
			<ToggleGroup
				type='single'
				aria-label='Фигура'
				value={selected}
				onValueChange={select}
				className='mt-8 max-w-full flex-wrap'
				spacing={1}
			>
				{choices.map(c => (
					<ToggleGroupItem key={c.figure} value={c.figure}>
						<span
							className='size-3 rounded-full border border-neutral-950'
							style={{ backgroundColor: c.color }}
						/>
						{c.label}
					</ToggleGroupItem>
				))}
			</ToggleGroup>
			<Comparison key={selected} choice={choice} />
		</main>
	)
}

function Comparison({ choice }: { choice: Choice }) {
	const [sheet, setSheet] = useState<Sheet | null>(null)
	const [failed, setFailed] = useState(false)
	const [preview, setPreview] = useState<number | 'all' | null>(null)
	const timer = useRef<number | undefined>(undefined)

	useEffect(() => {
		const controller = new AbortController()
		let image: ImageBitmap | undefined
		async function load() {
			const response = await fetch(`/hover-lab/frames/${choice.figure}`, {
				signal: controller.signal
			})
			if (!response.ok) throw new Error('Frames unavailable')
			image = await createImageBitmap(await response.blob())
			if (controller.signal.aborted) image.close()
			else setSheet({ image, count: Number(response.headers.get('X-Frames')) })
		}
		load().catch(() => {
			if (!controller.signal.aborted) setFailed(true)
		})
		return () => {
			controller.abort()
			window.clearTimeout(timer.current)
			image?.close()
		}
	}, [choice.figure])

	function play(index: number | 'all') {
		window.clearTimeout(timer.current)
		if (preview === index) {
			setPreview(null)
			return
		}
		setPreview(index)
		timer.current = window.setTimeout(() => setPreview(null), 1450)
	}

	return (
		<section className='mt-8' aria-label={choice.label}>
			<div className='mb-6 flex flex-wrap items-center justify-between gap-3'>
				<h2 className='text-2xl'>{choice.label}</h2>
				<Button
					disabled={!sheet}
					onClick={() => play('all')}
					className='rounded-xl'
				>
					{preview === 'all' ? <RotateCcw /> : <Play />}
					{preview === 'all' ? 'Вернуть все' : 'Проиграть все'}
				</Button>
			</div>
			{failed && (
				<p role='alert'>
					Не удалось загрузить кадры. Выберите другую фигуру или обновите
					страницу.
				</p>
			)}
			<div className='grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 xl:grid-cols-5 xl:gap-6'>
				{variants.map(({ name, hint }, i) => (
					<div key={name}>
						<Figure
							choice={choice}
							sheet={sheet}
							index={i}
							preview={preview === 'all' || preview === i}
							play={() => play(i)}
						/>
						<h3 className='mt-3 text-base sm:text-xl'>
							<span className='mr-2 text-sm text-muted-foreground'>
								0{i + 1}
							</span>
							{name}
						</h3>
						<p className='mt-2 text-sm leading-snug text-muted-foreground'>
							{hint}
						</p>
					</div>
				))}
			</div>
		</section>
	)
}

export function Figure({
	withLabel = false,
	choice,
	sheet,
	index,
	preview,
	play
}: {
	withLabel?: boolean
	choice: Choice
	sheet: Sheet | null
	index: number
	preview: boolean
	play: () => void
}) {
	const canvas = useRef<HTMLCanvasElement>(null)
	const player = useRef<ReturnType<typeof createPlayer> | null>(null)
	const [hover, setHover] = useState(false)
	const [focus, setFocus] = useState(false)
	const active = hover || focus || preview
	useEffect(() => {
		if (!sheet || !canvas.current) return
		const anim = createPlayer(canvas.current, sheet, index)
		player.current = anim
		return () => {
			anim.stop()
			player.current = null
		}
	}, [sheet, index])
	useEffect(() => {
		player.current?.setActive(active)
	}, [active, sheet])

	return (
		<Button
			variant='ghost'
			aria-label={
				withLabel
					? choice.label
					: `Проиграть вариант ${index + 1}. ${variants[index].name}`
			}
			className='group flex h-auto w-full flex-col items-start gap-0 rounded-3xl p-0 text-foreground hover:scale-100 hover:bg-transparent hover:text-foreground focus-visible:ring-inset active:scale-100 dark:hover:bg-transparent'
			onPointerEnter={e => {
				if (
					e.pointerType !== 'touch' &&
					!matchMedia('(prefers-reduced-motion: reduce)').matches
				)
					setHover(true)
			}}
			onPointerMove={e => {
				if (e.pointerType === 'touch') return
				const rect = e.currentTarget.getBoundingClientRect()
				player.current?.move((2 * (e.clientX - rect.left)) / rect.width - 1)
			}}
			onPointerLeave={() => setHover(false)}
			onFocus={e => {
				if (
					e.currentTarget.matches(':focus-visible') &&
					!matchMedia('(prefers-reduced-motion: reduce)').matches
				)
					setFocus(true)
			}}
			onBlur={() => setFocus(false)}
			onClick={play}
		>
			<span
				style={{ backgroundColor: choice.color }}
				className='relative block aspect-square w-full overflow-hidden rounded-3xl border border-neutral-950 dark:border-border'
			>
				<span data-figure className='relative block size-full'>
					{!sheet && (
						<Image
							src={`/images/figures/${choice.figure}-still.webp`}
							alt=''
							fill
							unoptimized
						/>
					)}
					<canvas
						ref={canvas}
						width={size}
						height={size}
						className='block size-full'
						aria-hidden='true'
					/>
				</span>
			</span>
			{withLabel && (
				<span
					style={{ '--category-color': choice.color } as React.CSSProperties}
					className='relative mt-2 mb-1 block w-fit font-heading text-base leading-tight font-semibold after:absolute after:inset-x-0 after:-bottom-0.5 after:h-0.5 after:origin-left after:scale-x-0 after:rounded-full after:bg-[var(--category-color)] group-hover:after:scale-x-100 group-focus-visible:after:scale-x-100 motion-safe:after:transition-transform motion-safe:after:duration-300 motion-safe:after:ease-in-out sm:mt-3 sm:text-lg'
				>
					{choice.label}
				</span>
			)}
		</Button>
	)
}
