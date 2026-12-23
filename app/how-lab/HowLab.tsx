'use client'

import { useState } from 'react'
import { Card } from '@/components/gooseui/card'
import { ToggleGroup, ToggleGroupItem } from '@/components/gooseui/toggle-group'
import { Example, HowTestsWork, steps } from '@/components/home/HowTestsWork'

const heading = 'text-3xl text-balance sm:text-4xl lg:text-5xl'
const title = 'Как устроены тесты'

function Gallery() {
	return (
		<section>
			<h2 className={heading}>{title}</h2>
			<div className='mt-8 grid gap-5 lg:grid-cols-3'>
				{steps.map((step, i) => (
					<Card
						key={step.title}
						style={{ backgroundColor: step.color }}
						className='gap-0 rounded-3xl border-0 p-6 text-neutral-950 shadow-none xl:p-8'
					>
						<div className='grid min-h-48 place-items-center pb-6'>
							<Example index={i} />
						</div>
						<h3 className='text-2xl'>{step.title}</h3>
						<p className='mt-2 leading-relaxed'>{step.text}</p>
					</Card>
				))}
			</div>
		</section>
	)
}

function Compact() {
	return (
		<section>
			<h2 className={heading + ' sm:text-center'}>{title}</h2>
			<ol className='mt-8 grid gap-7 md:grid-cols-3 md:gap-10'>
				{steps.map(({ title, text, color, icon: Icon }, i) => (
					<li
						key={title}
						className='grid grid-cols-[auto_1fr] items-start gap-x-4 md:block md:text-center'
					>
						<span
							className='relative row-span-2 mx-auto grid size-14 place-items-center rounded-2xl text-neutral-950 md:mb-5 md:size-16'
							style={{ backgroundColor: color }}
						>
							<Icon className='size-7' />
							<span className='absolute -right-1 -bottom-1 grid size-6 place-items-center rounded-full bg-neutral-950 text-xs font-semibold text-white'>
								{i + 1}
							</span>
						</span>
						<h3 className='text-xl lg:text-2xl'>{title}</h3>
						<p className='mx-auto mt-2 max-w-sm leading-relaxed text-muted-foreground'>
							{text}
						</p>
					</li>
				))}
			</ol>
		</section>
	)
}

const designs = [Gallery, Compact, HowTestsWork]
export function HowLab() {
	const [selected, setSelected] = useState('all')
	return (
		<main className='container py-8'>
			<div className='mb-10 flex flex-wrap items-center justify-between gap-4'>
				<h1 className='text-2xl'>Варианты секции</h1>
				<ToggleGroup
					type='single'
					value={selected}
					onValueChange={v => v && setSelected(v)}
					spacing={1}
					aria-label='Вариант секции'
				>
					{['Все', '01', '02', '03'].map((label, i) => (
						<ToggleGroupItem key={label} value={i ? String(i) : 'all'}>
							{label}
						</ToggleGroupItem>
					))}
				</ToggleGroup>
			</div>
			<div className='grid gap-20'>
				{designs.map((Design, i) =>
					selected === 'all' || selected === String(i + 1) ? (
						<div key={i}>
							<p className='mb-5 text-sm font-semibold text-muted-foreground'>
								0{i + 1} ·{' '}
								{
									['Карточки с примерами', 'Три шага', 'Интерактивный разбор'][
										i
									]
								}
							</p>
							<Design />
						</div>
					) : null
				)}
			</div>
		</main>
	)
}
