'use client'

import { useState } from 'react'
import {
	ArrowRight,
	ChartNoAxesColumn,
	Check,
	Download,
	Link2,
	Smartphone,
	Sparkles
} from 'lucide-react'
import { Button } from '@/components/gooseui/button'
import { Card } from '@/components/gooseui/card'
import { Progress } from '@/components/gooseui/progress'
import { BRAND_YELLOW, CATEGORY_UI } from '@/lib/quiz/category-ui'

export const steps = [
	{
		title: 'Ответьте на вопросы',
		text: 'На экране один вопрос. Если закроете вкладку, сможете продолжить с того же места без регистрации',
		color: CATEGORY_UI.personality.color,
		icon: Smartphone
	},
	{
		title: 'Изучите разбор',
		text: 'Сравните свои показатели с результатами других участников и получите советы по каждой шкале',
		color: CATEGORY_UI.emotions.color,
		icon: ChartNoAxesColumn
	},
	{
		title: 'Сохраните результат',
		text: 'Скачайте разбор в PDF или поделитесь ссылкой в Telegram, VK или WhatsApp',
		color: CATEGORY_UI.thinking.color,
		icon: Download
	}
]
const heading = 'text-3xl text-balance sm:text-4xl lg:text-5xl'
const title = 'Как устроены тесты'

export function Example({ index }: { index: number }) {
	return (
		<div
			aria-hidden
			className='relative mx-auto w-full max-w-72 text-left text-sm font-medium text-neutral-950'
		>
			<div className='absolute inset-1 rotate-6 rounded-2xl bg-black/10' />
			<div className='relative flex min-h-40 flex-col justify-center gap-3 rounded-2xl bg-white p-4 sm:p-5'>
				{index === 0 ? (
					<>
						<div className='flex items-center gap-3 text-xs'>
							<span className='shrink-0'>3 из 10</span>
							<Progress
								value={30}
								className='h-2 bg-neutral-100'
								indicatorClassName='bg-[#ffbe00]'
							/>
						</div>
						<strong>Мне легко знакомиться с новыми людьми</strong>
						<div
							className='flex items-center justify-between rounded-[var(--radius)] px-3 py-2'
							style={{ background: steps[0].color }}
						>
							Скорее да <Check className='size-4' />
						</div>
					</>
				) : index === 1 ? (
					<>
						<div className='flex items-center justify-between font-semibold'>
							Общительность <Sparkles className='size-5' />
						</div>
						{[75, 52].map((value, i) => (
							<div key={value} className='space-y-1'>
								<div className='flex justify-between text-xs'>
									<span>{i ? 'Среднее значение' : 'Ваш результат'}</span>
									<span>{value} / 100</span>
								</div>
								<Progress
									value={value}
									className='h-3 bg-neutral-100'
									indicatorClassName={i ? 'bg-[#9adcff]' : 'bg-[#ffbe00]'}
								/>
							</div>
						))}
					</>
				) : (
					<>
						<div className='flex items-center gap-2 font-semibold'>
							<Check className='size-6 rounded-full bg-[#9ce6c3] p-1' />
							Разбор готов
						</div>
						<div
							className='flex items-center justify-center gap-2 rounded-[var(--radius)] py-2'
							style={{ background: BRAND_YELLOW }}
						>
							<Download className='size-4' />
							Скачать PDF
						</div>
						<div className='flex items-center justify-center gap-2 text-xs'>
							<Link2 className='size-4' />
							Скопировать ссылку
						</div>
					</>
				)}
			</div>
		</div>
	)
}

export function HowTestsWork() {
	const [current, setCurrent] = useState(0)
	return (
		<section
			aria-labelledby='how-title'
			className='grid items-center gap-6 lg:grid-cols-2 lg:gap-14'
		>
			<div>
				<h2 id='how-title' className={heading}>
					{title}
				</h2>
				<div className='mt-6 grid gap-2'>
					{steps.map((step, i) => (
						<Button
							key={step.title}
							type='button'
							variant='ghost'
							aria-pressed={i === current}
							onClick={() => setCurrent(i)}
							className='h-auto w-full justify-start gap-3 p-3 text-left whitespace-normal aria-pressed:bg-muted sm:p-4'
						>
							<span
								aria-hidden='true'
								className='grid size-9 shrink-0 place-items-center rounded-full text-base font-semibold text-neutral-950'
								style={{ backgroundColor: step.color }}
							>
								{i + 1}
							</span>
							<span className='font-heading text-lg font-semibold sm:text-xl'>
								{step.title}
							</span>
							<ArrowRight
								aria-hidden='true'
								className='ml-auto size-5 shrink-0 transition-transform max-lg:rotate-90'
								style={{ opacity: current === i ? 1 : 0.25 }}
							/>
						</Button>
					))}
				</div>
			</div>
			<Card
				className='items-center gap-7 rounded-3xl border-0 px-5 py-9 text-neutral-950 shadow-none transition-colors duration-300 sm:p-12'
				style={{ backgroundColor: steps[current].color }}
			>
				<Example index={current} />
				<p
					aria-live='polite'
					className='max-w-md text-center leading-relaxed sm:text-lg'
				>
					{steps[current].text}
				</p>
			</Card>
		</section>
	)
}
