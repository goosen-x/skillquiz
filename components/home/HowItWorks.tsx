import type { ReactNode } from 'react'
import { ArrowLeft, Check, FileDown, MousePointer2, RotateCcw } from 'lucide-react'
import { BRAND_YELLOW, CATEGORY_UI } from '@/lib/quiz/category-ui'
import { cn } from '@/lib/utils'

const LILAC = CATEGORY_UI.personality.color
const SKY = CATEGORY_UI.emotions.color
const MINT = CATEGORY_UI.thinking.color

/** Экран вопроса, как в самом тесте */
function QuestionScreen() {
	const options = ['Сразу вливаюсь в разговор', 'Сначала присматриваюсь', 'Жду, пока подойдут ко мне', 'Ищу знакомых']
	return (
		<div className='mx-auto flex h-full w-full max-w-md flex-col rounded-t-3xl border border-b-0 border-neutral-950 bg-white p-5 sm:p-7'>
			<div className='flex items-center justify-between gap-3 text-xs font-semibold sm:text-sm'>
				<span className='text-neutral-600'>Тип темперамента</span>
				<span className='tabular-nums'>7 из 20</span>
			</div>
			<div className='mt-3 h-3.5 overflow-hidden rounded-full border border-neutral-950'>
				<div className='h-full w-[35%] border-r border-neutral-950' style={{ backgroundColor: LILAC }} />
			</div>
			<p className='mt-5 font-heading text-lg leading-snug font-bold sm:text-xl'>
				Вы пришли в незнакомую компанию. Что сделаете?
			</p>
			<div className='mt-5 mb-6 grid gap-2.5'>
				{options.map((option, i) => {
					const selected = i === 1
					return (
						<div
							key={option}
							className='relative flex items-center gap-3 rounded-[var(--radius)] border border-neutral-950 bg-white px-4 py-2.5 text-sm sm:text-base'
							style={selected ? { backgroundColor: `color-mix(in srgb, ${LILAC} 40%, white)` } : undefined}
						>
							<span
								className='grid size-7 shrink-0 place-items-center rounded-full border border-neutral-950 text-xs font-bold'
								style={selected ? { backgroundColor: LILAC } : undefined}
							>
								{selected ? <Check className='size-4' /> : i + 1}
							</span>
							{option}
							{selected && (
								<MousePointer2 className='absolute right-5 -bottom-4 z-10 size-8 fill-white' strokeWidth={1.75} />
							)}
						</div>
					)
				})}
			</div>
			<div className='mt-auto flex justify-between text-sm font-semibold'>
				<span className='flex items-center gap-2'>
					<ArrowLeft className='size-4' />
					Назад
				</span>
				<span className='flex items-center gap-2 font-medium text-neutral-600'>
					<RotateCcw className='size-3.5' />
					Сначала
				</span>
			</div>
		</div>
	)
}

const SCALES = [
	{ label: 'Общение', you: 0.82, avg: 0.55 },
	{ label: 'Порядок', you: 0.5, avg: 0.62 },
	{ label: 'Доверие', you: 0.74, avg: 0.58 },
	{ label: 'Чувства', you: 0.42, avg: 0.56 },
	{ label: 'Новое', you: 0.92, avg: 0.6 }
]
const CX = 130
const CY = 104
const R = 72
const at = (i: number, k: number) => {
	const a = -Math.PI / 2 + (i * 2 * Math.PI) / SCALES.length
	return [Math.round(CX + Math.cos(a) * R * k), Math.round(CY + Math.sin(a) * R * k)]
}
const shape = (value: (i: number) => number) => SCALES.map((_, i) => at(i, value(i)).join(',')).join(' ')

/** Диаграмма результата: ваши шкалы поверх средних */
function ResultChart() {
	return (
		<div className='w-full max-w-72 rounded-3xl border border-neutral-950 bg-white p-4'>
			<svg viewBox='-10 0 280 196' className='block w-full'>
				{[1, 0.66, 0.33].map(k => (
					<polygon key={k} points={shape(() => k)} fill='none' stroke='#0a0a0a' strokeOpacity='.18' />
				))}
				{SCALES.map((s, i) => (
					<line key={s.label} x1={CX} y1={CY} x2={at(i, 1)[0]} y2={at(i, 1)[1]} stroke='#0a0a0a' strokeOpacity='.18' />
				))}
				<polygon points={shape(i => SCALES[i].you)} fill={SKY} fillOpacity='.8' stroke='#0a0a0a' strokeWidth='2.5' strokeLinejoin='round' />
				<polygon points={shape(i => SCALES[i].avg)} fill='none' stroke='#0a0a0a' strokeWidth='1.5' strokeDasharray='4 4' strokeLinejoin='round' />
				{SCALES.map((s, i) => {
					const [x, y] = at(i, s.you)
					return <circle key={s.label} cx={x} cy={y} r='4' fill='#0a0a0a' />
				})}
				{SCALES.map((s, i) => {
					const [x, y] = at(i, 1.13)
					return (
						<text
							key={s.label}
							x={x}
							y={i === 0 ? y - 2 : i === 2 || i === 3 ? y + 10 : y + 4}
							textAnchor={i === 0 ? 'middle' : i < 3 ? 'start' : 'end'}
							className='fill-neutral-950 text-[12px] font-semibold'
						>
							{s.label}
						</text>
					)
				})}
			</svg>
			<div className='mt-2 flex justify-center gap-5 text-xs font-medium'>
				<span className='flex items-center gap-1.5'>
					<span className='size-3 rounded-full border border-neutral-950' style={{ backgroundColor: SKY }} />
					Вы
				</span>
				<span className='flex items-center gap-1.5'>
					<span className='w-5 border-t border-dashed border-neutral-950' />
					Другие
				</span>
			</div>
		</div>
	)
}

/** Лист PDF и кнопки «Поделиться», как под результатом */
function SaveAndShare() {
	const chip = 'flex items-center gap-1.5 rounded-[var(--radius)] border border-neutral-950 bg-white px-3 py-1.5'
	return (
		<div className='relative h-60 w-full max-w-72'>
			<div className='absolute top-1 left-2 h-56 w-42 -rotate-4 rounded-2xl border border-neutral-950 bg-white p-4'>
				<div className='flex items-center justify-between'>
					<span className='rounded-md bg-neutral-950 px-2 py-0.5 text-[0.6875rem] font-bold text-white'>PDF</span>
					<span className='size-6 rounded-full border border-neutral-950' style={{ backgroundColor: MINT }} />
				</div>
				<p className='mt-3 font-heading text-base leading-tight font-bold'>Ваш результат</p>
				<div className='mt-3 grid gap-2.5'>
					{[82, 50, 74].map(v => (
						<div key={v} className='h-2.5 overflow-hidden rounded-full border border-neutral-950'>
							<div className='h-full border-r border-neutral-950' style={{ width: `${v}%`, backgroundColor: MINT }} />
						</div>
					))}
				</div>
				<div className='mt-4 grid gap-2'>
					{['w-full', 'w-11/12', 'w-2/3'].map(w => (
						<div key={w} className={cn('h-1.5 rounded-full bg-neutral-200', w)} />
					))}
				</div>
			</div>
			<div className='absolute right-0 bottom-3 grid justify-items-end gap-2 text-sm font-semibold'>
				<span className={chip}>Telegram</span>
				<span className={chip}>VK</span>
				<span className={chip}>WhatsApp</span>
				<span className={chip} style={{ backgroundColor: BRAND_YELLOW }}>
					<FileDown className='size-4' />
					Скачать PDF
				</span>
			</div>
		</div>
	)
}

function Step({ title, text, color, className, children }: {
	title: string
	text: string
	color: string
	className?: string
	children: ReactNode
}) {
	return (
		<li
			style={{ backgroundColor: color }}
			className={cn('flex flex-col gap-7 overflow-hidden rounded-3xl p-6 text-neutral-950 sm:p-8', className)}
		>
			<div>
				<h3 className='text-2xl'>{title}</h3>
				<p className='mt-2 max-w-md leading-relaxed'>{text}</p>
			</div>
			{children}
		</li>
	)
}

const ROW = 'xl:[&>div:first-child]:flex-1 sm:flex-row sm:items-center sm:justify-between lg:flex-col lg:items-start xl:flex-row xl:items-center'
const SIDE = 'flex w-full shrink-0 justify-center sm:w-72 lg:w-full xl:w-72'

export function HowItWorks() {
	return (
		<ol className='grid gap-5 lg:grid-cols-2'>
			<Step
				title='Ответьте на вопросы'
				text='На экране один вопрос. Если закроете вкладку, сможете продолжить с того же места без регистрации'
				color={LILAC}
				className='pb-0 sm:pb-0 lg:col-span-2 lg:flex-row lg:justify-between xl:col-span-1 xl:row-span-2 xl:flex-col'
			>
				<div aria-hidden='true' className='flex-1 lg:max-w-md xl:max-w-none'>
					<QuestionScreen />
				</div>
			</Step>
			<Step
				title='Изучите разбор'
				text='Сравните свои показатели с результатами других участников и получите советы по каждой шкале'
				color={SKY}
				className={ROW}
			>
				<div aria-hidden='true' className={SIDE}>
					<ResultChart />
				</div>
			</Step>
			<Step
				title='Сохраните результат'
				text='Скачайте разбор в PDF или поделитесь ссылкой в Telegram, VK или WhatsApp'
				color={MINT}
				className={ROW}
			>
				<div aria-hidden='true' className={SIDE}>
					<SaveAndShare />
				</div>
			</Step>
		</ol>
	)
}
