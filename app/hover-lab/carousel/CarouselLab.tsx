'use client'

import { useEffect, useRef, useState } from 'react'
import { Play, RotateCcw } from 'lucide-react'
import { Button } from '@/components/gooseui/button'
import { ToggleGroup, ToggleGroupItem } from '@/components/gooseui/toggle-group'
import { CategoryCarousel } from '@/components/home/CategoryCarousel'
import { type Choice, Figure } from '../HoverLab'
import { type Sheet, variants } from '../motion'

export function CarouselLab({ choices }: { choices: Choice[] }) {
	const [selection, select] = useState('all')
	const [sheets, setSheets] = useState<Record<string, Sheet>>({})
	const [failed, setFailed] = useState<string[]>([])
	const [playing, setPlaying] = useState('')
	const timer = useRef<number | undefined>(undefined)

	useEffect(() => {
		const controller = new AbortController()
		const images: ImageBitmap[] = []
		// One decoded sheet per category, shared across all five rows.
		async function load(group: Choice[]) {
			for (const { figure, label } of group) {
				if (controller.signal.aborted) return
				try {
					const response = await fetch(`/hover-lab/frames/${figure}`, {
						signal: controller.signal
					})
					if (!response.ok) throw new Error('Frames unavailable')
					const image = await createImageBitmap(await response.blob())
					if (controller.signal.aborted) {
						image.close()
						return
					}
					images.push(image)
					const sheet = {
						image,
						count: Number(response.headers.get('X-Frames'))
					}
					setSheets(current => ({ ...current, [figure]: sheet }))
				} catch {
					if (!controller.signal.aborted)
						setFailed(current => [...current, label])
				}
			}
		}
		for (let i = 0; i < 2; i++) void load(choices.filter((_, j) => j % 2 === i))
		return () => {
			controller.abort()
			images.forEach(image => image.close())
			window.clearTimeout(timer.current)
		}
	}, [choices])

	function play(id: string) {
		window.clearTimeout(timer.current)
		setPlaying(playing === id ? '' : id)
		timer.current = window.setTimeout(() => setPlaying(''), 1500)
	}

	const loaded = Object.keys(sheets).length
	return (
		<main className='container py-8 sm:py-10'>
			<h1 className='text-3xl sm:text-5xl'>Тесты по темам</h1>
			<p className='mt-3 text-sm text-muted-foreground sm:text-base'>
				Наведите курсор на карточку и отведите его. На телефоне коснитесь
				фигуры.
			</p>
			<div className='my-6 flex flex-wrap items-center justify-between gap-3'>
				<ToggleGroup
					type='single'
					aria-label='Вариант анимации'
					value={selection}
					onValueChange={select}
					className='max-w-full flex-wrap'
				>
					<ToggleGroupItem value='all'>Все</ToggleGroupItem>
					{variants.map(({ name }, i) => (
						<ToggleGroupItem key={name} value={String(i)} aria-label={name}>
							{i + 1}
							<span className='hidden xl:inline'>{name}</span>
						</ToggleGroupItem>
					))}
				</ToggleGroup>
				<Button
					className='rounded-xl'
					disabled={loaded + failed.length < choices.length || !loaded}
					onClick={() => play('all')}
				>
					{playing === 'all' ? <RotateCcw /> : <Play />}
					{loaded + failed.length < choices.length
						? `Загрузка ${loaded} из ${choices.length}`
						: playing === 'all'
							? 'Вернуть все'
							: 'Проиграть все'}
				</Button>
			</div>
			{failed.length > 0 && (
				<p role='alert'>Не загрузились анимации для тем {failed.join(', ')}</p>
			)}
			{variants.map(
				({ name, hint }, i) =>
					(selection === 'all' || selection === String(i)) && (
						<section
							key={name}
							className='border-t py-8'
							aria-labelledby={`variant-${i}`}
						>
							<div className='flex min-h-10 flex-wrap items-baseline gap-x-5 gap-y-2 pr-24'>
								<h2 id={`variant-${i}`} className='text-xl sm:text-3xl'>
									<span className='mr-3 text-muted-foreground'>0{i + 1}</span>
									{name}
								</h2>
								<p className='hidden text-sm text-muted-foreground lg:block'>
									{hint}
								</p>
							</div>
							<CategoryCarousel
								label={name}
								tiles={choices.map(choice => {
									const id = i + '-' + choice.figure
									return (
										<Figure
											key={id}
											choice={choice}
											sheet={sheets[choice.figure] ?? null}
											index={i}
											withLabel
											preview={playing === 'all' || playing === id}
											play={() => play(id)}
										/>
									)
								})}
							/>
						</section>
					)
			)}
		</main>
	)
}
