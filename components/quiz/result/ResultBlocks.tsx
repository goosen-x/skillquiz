import { FigureView } from '@/components/quiz/FigureView'
import type { Figure } from '@/lib/quiz/figures'
import { AlertTriangle, CheckCircle2, CircleX, Info, Sparkles, Sprout, Target } from 'lucide-react'
import type { BlockOf, ResultBlock } from '@/lib/quiz/blocks'
import type { CategoryId } from '@/lib/quiz/categories'
import { CATEGORY_UI } from '@/lib/quiz/category-ui'
import { QUIZ_ICONS } from '@/lib/quiz/quiz-icons'
import { CardPattern } from '@/components/ui/card-pattern'
import { cn, formatDescription } from '@/lib/utils'
import { Bars, Gauge, Radar } from './charts'
import { Comparison } from './Comparison'

function Section({
	title,
	children,
	className,
	icon
}: {
	title?: string
	children: React.ReactNode
	className?: string
	icon?: React.ReactNode
}) {
	return (
		<section className={cn('rounded-3xl border border-border bg-card p-5 sm:p-7', className)}>
			{title && (
				<h2 className='mb-4 flex items-center gap-2 text-xl sm:text-2xl'>
					{icon}
					{title}
				</h2>
			)}
			{children}
		</section>
	)
}

function Hero({ data, category, slug }: { data: BlockOf<'hero'>['data']; category: CategoryId; slug: string }) {
	const ui = CATEGORY_UI[category]
	const Icon = QUIZ_ICONS[slug] ?? ui.icon
	return (
		<section
			style={{ '--cat': ui.color } as React.CSSProperties}
			className='relative overflow-hidden rounded-3xl border bg-(--cat) p-6 text-neutral-950 sm:p-9 dark:bg-card dark:text-foreground'
			data-testid='result-hero'
		>
			<div aria-hidden='true' className='pointer-events-none absolute inset-0 opacity-[0.1]'>
				<CardPattern variant={ui.pattern} uid='result-hero' />
			</div>
			<span className='absolute top-6 right-6 grid h-14 w-14 place-items-center rounded-2xl border border-neutral-950 bg-white text-neutral-950 dark:bg-(--cat) [corner-shape:squircle] sm:top-8 sm:right-8'>
				<Icon className='h-7 w-7' aria-hidden='true' />
			</span>
			<p className='relative pr-20 text-sm font-semibold tracking-wide uppercase'>{data.eyebrow}</p>
			<div className='relative mt-3 flex flex-col gap-4 sm:flex-row sm:items-end sm:pr-20 sm:justify-between'>
				<p className='font-heading text-3xl leading-tight font-bold sm:text-5xl dark:text-primary'>{data.title}</p>
				{data.value && (
					<p className='shrink-0 font-heading text-4xl font-bold tabular-nums sm:text-5xl' data-testid='result-value'>
						{data.value}
					</p>
				)}
			</div>
			<p className='relative mt-4 max-w-2xl text-lg leading-relaxed'>{formatDescription(data.summary)}</p>
		</section>
	)
}

function Strengths({ data }: { data: BlockOf<'strengths'>['data'] }) {
	return (
		<div className='grid gap-4 md:grid-cols-2'>
			<Section title='Сильные стороны' icon={<Sparkles className='h-5 w-5 text-success' aria-hidden='true' />}>
				<ul className='space-y-3'>
					{data.strengths.map(s => (
						<li key={s} className='flex gap-3 leading-relaxed'>
							<CheckCircle2 className='mt-0.5 h-5 w-5 shrink-0 text-success' aria-hidden='true' />
							<span>{s}</span>
						</li>
					))}
				</ul>
			</Section>
			<Section title='Зоны роста' icon={<Sprout className='h-5 w-5 text-warning' aria-hidden='true' />}>
				<ul className='space-y-3'>
					{data.growth.map(s => (
						<li key={s} className='flex gap-3 leading-relaxed'>
							<Target className='mt-0.5 h-5 w-5 shrink-0 text-warning' aria-hidden='true' />
							<span>{s}</span>
						</li>
					))}
				</ul>
			</Section>
		</div>
	)
}

const AnswerFigure = ({ figure, label }: { figure: Figure; label: string }) => (
	<FigureView figure={figure} label={label} className='mt-1.5 w-20 rounded-lg border bg-white' />
)

function AnswerReview({ data }: { data: BlockOf<'answerReview'>['data'] }) {
	return (
		<Section title={`Разбор ответов: ${data.correctCount} из ${data.total} верно`}>
			<ol className='space-y-4'>
				{data.items.map(item => (
					<li key={item.n} className={cn('rounded-2xl border p-4', item.correct ? 'bg-success/5' : 'bg-destructive/5')}>
						<p className='font-semibold leading-snug'>
							{item.n}. {item.question}
						</p>
						{item.figure && (
							<FigureView
								figure={item.figure}
								label='Рисунок к заданию'
								className={cn('mt-3 rounded-xl bg-white', item.figure.type === 'matrix' ? 'w-44 p-1' : 'w-28 border')}
							/>
						)}
						<p className='mt-2 flex gap-2 text-sm'>
							{item.correct ? (
								<CheckCircle2 className='h-4 w-4 shrink-0 text-success' aria-hidden='true' />
							) : (
								<CircleX className='h-4 w-4 shrink-0 text-destructive' aria-hidden='true' />
							)}
							<span>
								Ваш ответ: <span className='font-medium'>{item.yourAnswer}</span>
								{item.yourFigure && <AnswerFigure figure={item.yourFigure} label={item.yourAnswer} />}
							</span>
						</p>
						{!item.correct && (
							<p className='mt-2 pl-6 text-sm'>
								Верно: <span className='font-medium'>{item.correctAnswer}</span>
								{item.correctFigure && <AnswerFigure figure={item.correctFigure} label={item.correctAnswer} />}
							</p>
						)}
						<p className='mt-2 pl-6 text-sm leading-relaxed text-muted-foreground'>{item.explanation}</p>
					</li>
				))}
			</ol>
		</Section>
	)
}

function Disclaimer({ data }: { data: BlockOf<'disclaimer'>['data'] }) {
	return (
		<aside
			className={cn(
				'flex gap-3 rounded-2xl border p-4 text-sm leading-relaxed',
				data.seekHelp ? 'bg-warning/10' : 'bg-muted/40 text-muted-foreground'
			)}
			data-testid='result-disclaimer'
		>
			{data.seekHelp ? (
				<AlertTriangle className='mt-0.5 h-5 w-5 shrink-0 text-warning' aria-hidden='true' />
			) : (
				<Info className='mt-0.5 h-5 w-5 shrink-0' aria-hidden='true' />
			)}
			<div className='space-y-2'>
				{data.kind === 'psychology' ? (
					<p>
						Это не диагноз и не замена консультации специалиста. Тест помогает посмотреть на себя со стороны, но
						учитывает только ваши ответы на вопросы, а не всю жизненную ситуацию.
					</p>
				) : (
					<p>
						Это не индивидуальная инвестиционная или финансовая рекомендация. Расчёт ориентировочный и строится
						только на ваших ответах.
					</p>
				)}
				{data.seekHelp && (
					<p className='font-medium text-foreground'>
						Ваш результат говорит о том, что стоит поговорить с психологом, психотерапевтом или врачом. Если вам
						сейчас очень плохо или появились мысли о самоповреждении, звоните 112.
					</p>
				)}
			</div>
		</aside>
	)
}

/** Один блок. switch исчерпывающий: новый тип блока без отрисовки не соберётся */
export function ResultBlockView({
	block,
	quizCode,
	category,
	slug
}: {
	block: ResultBlock
	quizCode: string
	category: CategoryId
	slug: string
}) {
	switch (block.type) {
		case 'hero':
			return <Hero data={block.data} category={category} slug={slug} />
		case 'gauge':
			return (
				<Section title={block.data.label}>
					<Gauge data={block.data} />
				</Section>
			)
		case 'scaleChart':
			return (
				<Section title={block.data.title}>
					{block.data.chart === 'radar' ? (
						<>
							<Radar items={block.data.items} />
							<div className='mt-6'>
								<Bars items={block.data.items} />
							</div>
						</>
					) : (
						<Bars items={block.data.items} />
					)}
				</Section>
			)
		case 'scaleDetails':
			return (
				<Section title={block.data.title}>
					<div className='space-y-5'>
						{block.data.items.map(item => (
							<div key={item.id}>
								<p className='flex flex-wrap items-baseline justify-between gap-x-3 font-semibold'>
									<span>{item.label}</span>
									<span className='text-sm font-medium text-muted-foreground'>
										{item.level}, {item.percent}%
									</span>
								</p>
								<p className='mt-1.5 leading-relaxed text-muted-foreground'>{item.text}</p>
							</div>
						))}
					</div>
				</Section>
			)
		case 'text':
			return (
				<Section title={block.data.title}>
					<div className='space-y-3 text-[1.0625rem] leading-relaxed'>
						{block.data.paragraphs.map(p => (
							<p key={p}>{p}</p>
						))}
					</div>
				</Section>
			)
		case 'list':
			return (
				<Section title={block.data.title}>
					<ul className='space-y-2.5'>
						{block.data.items.map(item => (
							<li key={item} className='flex gap-3 leading-relaxed'>
								<span className='mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-foreground' aria-hidden='true' />
								<span>{item}</span>
							</li>
						))}
					</ul>
				</Section>
			)
		case 'strengths':
			return <Strengths data={block.data} />
		case 'recommendations':
			return (
				<Section title={block.data.title} className='border-border'>
					<ol className='space-y-3'>
						{block.data.items.map((item, i) => (
							<li key={item} className='flex gap-3 leading-relaxed'>
								<span className='flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-neutral-950 bg-primary text-xs font-bold text-primary-foreground'>
									{i + 1}
								</span>
								<span>{item}</span>
							</li>
						))}
					</ol>
				</Section>
			)
		case 'secondary':
			return (
				<Section title={block.data.title}>
					<p className='font-heading text-xl font-bold'>
						{block.data.typeTitle} <span className='text-base font-medium text-muted-foreground'>· {block.data.percent}% ответов</span>
					</p>
					<p className='mt-2 leading-relaxed text-muted-foreground'>{block.data.text}</p>
				</Section>
			)
		case 'comparison':
			return <Comparison data={block.data} code={quizCode} />
		case 'answerReview':
			return <AnswerReview data={block.data} />
		case 'breakdown':
			return (
				<Section title={block.data.title}>
					<dl className='divide-y divide-border'>
						{block.data.items.map(item => (
							<div key={item.label} className='flex items-baseline justify-between gap-4 py-3'>
								<dt className='text-muted-foreground'>{item.label}</dt>
								<dd className='shrink-0 text-right font-semibold tabular-nums'>{item.value}</dd>
							</div>
						))}
					</dl>
				</Section>
			)
		case 'disclaimer':
			return <Disclaimer data={block.data} />
		default: {
			const never: never = block
			return never
		}
	}
}

export function ResultBlocks({
	blocks,
	code,
	category,
	slug
}: {
	blocks: ResultBlock[]
	code: string
	category: CategoryId
	slug: string
}) {
	return (
		<div className='space-y-4 sm:space-y-5' data-testid='result-blocks'>
			{blocks.map((block, i) => (
				<div key={`${block.type}-${i}`} data-block={block.type}>
					<ResultBlockView block={block} quizCode={code} category={category} slug={slug} />
				</div>
			))}
		</div>
	)
}
