'use client'

import { useMemo, useState } from 'react'
import { Grid3X3, List, Search, X } from 'lucide-react'
import type { QuizCard as Card } from '@/lib/quiz/catalog'
import { QuizCard } from './QuizCard'
import { cn } from '@/lib/utils'

const SORTS = { default: 'По умолчанию', alpha: 'По алфавиту', short: 'Сначала короткие' } as const
type Sort = keyof typeof SORTS

const VIEWS = [
	{ id: 'tile', label: 'Плиткой', Icon: Grid3X3 },
	{ id: 'row', label: 'Списком', Icon: List }
] as const

const norm = (s: string) => s.toLowerCase().replace(/ё/g, 'е')

export function Catalog({ cards }: { cards: Card[] }) {
	const [query, setQuery] = useState('')
	const [view, setView] = useState<'tile' | 'row'>('tile')
	const [sort, setSort] = useState<Sort>('default')

	const found = useMemo(() => {
		const q = norm(query.trim())
		const list = cards.filter(c => !q || norm(`${c.title} ${c.summary} ${c.question} ${c.categoryTitle}`).includes(q))
		if (sort === 'alpha') list.sort((a, b) => a.title.localeCompare(b.title, 'ru'))
		if (sort === 'short') list.sort((a, b) => a.minutes - b.minutes || a.questions - b.questions)
		return list
	}, [cards, query, sort])

	return (
		<div>
			<div className='z-30 flex flex-wrap items-center gap-3 rounded-2xl border border-border bg-background/90 p-3 backdrop-blur-xl sm:sticky sm:top-[calc(var(--chrome-h,4rem)+0.5rem)] sm:p-4'>
				<span className='order-2 shrink-0 text-sm text-muted-foreground sm:order-none' role='status'>
					Найдено: {found.length}
				</span>
				<div className='relative w-full sm:mx-auto sm:w-auto sm:max-w-md sm:flex-1'>
					<Search
						className='pointer-events-none absolute top-1/2 left-4 h-4.5 w-4.5 -translate-y-1/2 text-muted-foreground'
						aria-hidden='true'
					/>
					<input
						type='search'
						value={query}
						onChange={e => setQuery(e.target.value)}
						placeholder='Стресс, темперамент, деньги…'
						aria-label='Поиск по тестам'
						className='h-11 w-full rounded-xl border border-input bg-background pr-11 pl-11 text-base [&::-webkit-search-cancel-button]:hidden'
					/>
					{query && (
						<button
							type='button'
							onClick={() => setQuery('')}
							aria-label='Очистить поиск'
							className='absolute top-1/2 right-2 -translate-y-1/2 rounded-lg p-2 text-muted-foreground hover:bg-muted'
						>
							<X className='h-4 w-4' />
						</button>
					)}
				</div>
				<div className='order-3 ml-auto flex items-center gap-2 sm:order-none sm:ml-0'>
					{VIEWS.map(({ id, label, Icon }) => (
						<button
							key={id}
							type='button'
							onClick={() => setView(id)}
							aria-pressed={view === id}
							aria-label={label}
							title={label}
							className={cn(
								'grid h-10 w-10 place-items-center rounded-xl transition-colors',
								view === id
									? 'bg-primary text-primary-foreground'
									: 'text-muted-foreground hover:bg-primary/25 hover:underline hover:decoration-primary hover:decoration-[3px] hover:underline-offset-4'
							)}
						>
							<Icon className='h-4 w-4' />
						</button>
					))}
					<select
						value={sort}
						onChange={e => setSort(e.target.value as Sort)}
						aria-label='Сортировка'
						className='h-10 max-w-40 rounded-xl border border-input bg-background px-3 text-sm'
					>
						{Object.entries(SORTS).map(([id, label]) => (
							<option key={id} value={id}>
								{label}
							</option>
						))}
					</select>
				</div>
			</div>

			{found.length === 0 ? (
				<p className='mt-10 text-center text-muted-foreground'>Ничего не нашлось. Попробуйте другое слово.</p>
			) : (
				<div className={cn('mt-6 grid grid-cols-1 gap-4', view === 'tile' && 'sm:grid-cols-2 lg:grid-cols-3')}>
					{found.map(c => (
						<QuizCard key={c.slug} quiz={c} layout={view} />
					))}
				</div>
			)}
		</div>
	)
}
