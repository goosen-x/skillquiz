'use client'

import { useMemo, useRef, useState } from 'react'
import { ArrowDownUp, LayoutGrid, List, Search, X } from 'lucide-react'
import { Button } from '@/components/gooseui/button'
import { Input } from '@/components/gooseui/input'
import { Select, SelectOption } from '@/components/gooseui/select'
import { ToggleGroup, ToggleGroupItem } from '@/components/gooseui/toggle-group'
import { testsLabel } from '@/lib/utils/pluralize'
import styles from './Catalog.module.css'
import type { QuizCard as Card } from '@/lib/quiz/catalog'
import { QuizCard } from './QuizCard'
import { cn } from '@/lib/utils'

export const SORTS = {
	default: 'По умолчанию',
	alpha: 'По алфавиту',
	short: 'Сначала короткие'
} as const
type Sort = keyof typeof SORTS

const norm = (s: string) => s.toLowerCase().replace(/ё/g, 'е')

export function useCatalog(cards: Card[]) {
	const [query, setQuery] = useState('')
	const [view, setView] = useState<'tile' | 'row'>('tile')
	const [sort, setSort] = useState<Sort>('default')

	const found = useMemo(() => {
		const q = norm(query.trim())
		const list = cards.filter(
			c =>
				!q ||
				norm(
					`${c.title} ${c.summary} ${c.question} ${c.categoryTitle}`
				).includes(q)
		)
		if (sort === 'alpha')
			list.sort((a, b) => a.title.localeCompare(b.title, 'ru'))
		if (sort === 'short')
			list.sort((a, b) => a.minutes - b.minutes || a.questions - b.questions)
		return list
	}, [cards, query, sort])

	return { query, setQuery, view, setView, sort, setSort, found }
}

type Controls = ReturnType<typeof useCatalog>

export function CatalogToolbar({
	controls,
	countFirst = false,
	placeholder = 'Поиск по тестам',
	sortControl,
	className
}: {
	controls: Controls
	countFirst?: boolean
	placeholder?: string
	sortControl?: React.ReactNode
	className?: string
}) {
	const { found, query, setQuery, sort, setSort, view, setView } = controls
	const input = useRef<HTMLInputElement>(null)
	const count = (
		<span data-catalog-count className={styles.count}>
			{testsLabel(found.length)}
		</span>
	)
	const onSort = (value: string) => setSort(value as keyof typeof SORTS)

	return (
		<div className={cn(styles.bar, className)}>
			{countFirst && count}
			<div data-catalog-search className={styles.search}>
				<Search className='pointer-events-none size-5 shrink-0' aria-hidden />
				<Input
					ref={input}
					type='search'
					value={query}
					onChange={event => setQuery(event.target.value)}
					aria-label='Поиск по тестам'
					placeholder={placeholder}
				/>
				{query && (
					<Button
						type='button'
						variant='ghost'
						size='icon'
						aria-label='Очистить поиск'
						className='size-8 rounded-full hover:text-primary-foreground'
						data-corner='round'
						onClick={() => {
							setQuery('')
							input.current?.focus()
						}}
					>
						<X aria-hidden />
					</Button>
				)}
				{!countFirst && count}
			</div>
			{sortControl ?? (
				<div data-catalog-sort className={styles.sort}>
					<ArrowDownUp
						className='pointer-events-none absolute z-10 size-4'
						aria-hidden
					/>
					<Select aria-label='Сортировка' value={sort} onValueChange={onSort}>
						{Object.entries(SORTS).map(([id, label]) => (
							<SelectOption key={id} value={id}>
								{label}
							</SelectOption>
						))}
					</Select>
				</div>
			)}
			<ToggleGroup
				type='single'
				variant='ghost'
				size='icon'
				spacing={1}
				data-catalog-views
				className={styles.views}
				aria-label='Вид каталога'
				value={view}
				onValueChange={value => setView(value as Controls['view'])}
			>
				<ToggleGroupItem value='tile' aria-label='Плиткой'>
					<LayoutGrid className='size-[1.125rem]' aria-hidden />
				</ToggleGroupItem>
				<ToggleGroupItem value='row' aria-label='Списком'>
					<List className='size-5' aria-hidden />
				</ToggleGroupItem>
			</ToggleGroup>
		</div>
	)
}

export function Catalog({ cards }: { cards: Card[] }) {
	const controls = useCatalog(cards)
	return (
		<div>
			<div className='z-30 bg-background/95 backdrop-blur-xl sm:sticky sm:top-[var(--chrome-h,4rem)] sm:py-2'>
				<CatalogToolbar controls={controls} className={styles.catalogToolbar} />
			</div>
			<CatalogResults found={controls.found} view={controls.view} />
		</div>
	)
}

export function CatalogResults({
	found,
	view
}: Pick<ReturnType<typeof useCatalog>, 'found' | 'view'>) {
	if (!found.length) {
		return (
			<p role='status' className='mt-10 text-center text-muted-foreground'>
				Ничего не нашлось. Попробуйте другое слово.
			</p>
		)
	}
	return (
		<>
			<span className='sr-only' role='status'>
				Найдено {testsLabel(found.length)}
			</span>
			<div
				className={cn(
					'mt-6 grid grid-cols-1 gap-4',
					view === 'tile' && 'sm:grid-cols-2 lg:grid-cols-3'
				)}
			>
				{found.map(c => (
					<QuizCard key={c.slug} quiz={c} layout={view} />
				))}
			</div>
		</>
	)
}
