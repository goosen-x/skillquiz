'use client'

import { useEffect, useRef, useState } from 'react'
import { Search, X } from 'lucide-react'
import { Button } from '@/components/gooseui/button'
import { MasonryGrid, masonryRef } from '@/components/gooseui/masonry-grid'
import { Input } from '@/components/gooseui/input'
import type { CategoryId } from '@/lib/quiz/categories'
import type { Post } from '@/lib/types/post'
import { cn } from '@/lib/utils'
import { ArticleCard } from './ArticleCard'
import styles from './BlogListing.module.css'

type ListItem = Pick<
	Post,
	'slug' | 'title' | 'excerpt' | 'date' | 'coverImage'
> & {
	category?: CategoryId
	minutes: number
}

type Category = { id: CategoryId; label: string; color: string; count: number }
const normalize = (value: string) => value.toLowerCase().replace(/ё/g, 'е')

export function BlogListing({
	posts,
	categories
}: {
	posts: ListItem[]
	categories: Category[]
}) {
	const [category, setCategory] = useState<CategoryId | null>(null)
	const [layout, setLayout] = useState<'masonry' | 'grid' | 'staggered'>(
		'masonry'
	)
	const [query, setQuery] = useState('')
	const input = useRef<HTMLInputElement>(null)

	// Статическая страница отдаёт все статьи, а ссылку с рубрикой применяем при открытии.
	useEffect(() => {
		const readFilters = () => {
			const params = new URLSearchParams(window.location.search)
			const id = params.get('category')
			const mode = params.get('layout')
			setLayout(mode === 'grid' || mode === 'staggered' ? mode : 'masonry')
			setCategory(categories.find(c => c.id === id)?.id ?? null)
		}
		readFilters()
		window.addEventListener('popstate', readFilters)
		return () => window.removeEventListener('popstate', readFilters)
	}, [categories])

	function selectCategory(id: CategoryId | null) {
		setCategory(id)
		const url = new URL(window.location.href)
		if (id) url.searchParams.set('category', id)
		else url.searchParams.delete('category')
		window.history.replaceState(null, '', url)
	}

	const term = normalize(query.trim())
	const results = posts.filter(
		post =>
			(!category || post.category === category) &&
			(!term || normalize(post.title + ' ' + post.excerpt).includes(term))
	)
	const filters = [
		{ id: null, label: 'Все статьи', count: 0, color: 'var(--color-primary)' },
		...categories
	]

	return (
		<>
			<div className='flex flex-wrap items-center gap-3 lg:gap-4'>
				<div className='relative min-w-0 flex-[1_1_15rem]'>
					<Search
						className='pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted-foreground'
						aria-hidden='true'
					/>
					<Input
						ref={input}
						type='search'
						value={query}
						onChange={event => setQuery(event.target.value)}
						placeholder='Поиск по статьям'
						aria-label='Поиск по статьям'
						className='h-12 rounded-[var(--radius)] border-border bg-card px-12 dark:bg-card [&::-webkit-search-cancel-button]:hidden'
					/>
					{query && (
						<Button
							variant='ghost'
							size='icon'
							aria-label='Очистить поиск'
							onClick={() => {
								setQuery('')
								input.current?.focus()
							}}
							className='absolute top-1/2 right-2 -translate-y-1/2 rounded-full'
						>
							<X aria-hidden='true' />
						</Button>
					)}
				</div>
				<nav
					aria-label='Рубрики блога'
					data-corner='round'
					className='grid w-full grid-cols-2 gap-2 sm:grid-cols-4 xl:flex xl:w-auto'
				>
					{filters.map(({ id, label, count, color }) => (
						<Button
							key={id ?? 'all'}
							type='button'
							aria-pressed={category === id}
							onClick={() => selectCategory(id)}
							style={category === id ? undefined : { backgroundColor: color }}
							className='h-10 border border-neutral-950 px-2 text-neutral-950 shadow-none aria-pressed:bg-neutral-950 aria-pressed:text-white xl:h-12 xl:px-3 dark:aria-pressed:border-white dark:aria-pressed:bg-white dark:aria-pressed:text-neutral-950'
						>
							{label}
							{count > 0 && <span className='text-xs opacity-70'>{count}</span>}
						</Button>
					))}
				</nav>
			</div>
			<p className='sr-only' role='status'>
				Найдено статей: {results.length}
			</p>
			{results.length === 0 ? (
				<div className='py-20 text-center'>
					<p className='text-lg text-muted-foreground'>Ничего не нашлось.</p>
					<Button
						className='mt-4'
						onClick={() => {
							setQuery('')
							selectCategory(null)
							input.current?.focus()
						}}
					>
						Сбросить фильтры
					</Button>
				</div>
			) : (
				<MasonryGrid
					ref={masonryRef}
					layout={layout}
					gap='1.5rem'
					minColumnWidth='var(--feed-min)'
					className={cn(styles.feed, 'mt-8')}
				>
					{results.map((post, index) => (
						<ArticleCard
							key={post.slug}
							{...post}
							cover={post.coverImage}
							first={index === 0}
							category={categories.find(c => c.id === post.category)}
							sizes='(min-width: 90rem) 27.5rem, (min-width: 64rem) calc((100vw - 7rem) / 3), (min-width: 40rem) calc(50vw - 2.25rem), calc(100vw - 2rem)'
							coverClassName={styles.cover}
							excerptClassName={cn(styles.summary, 'line-clamp-2')}
						/>
					))}
				</MasonryGrid>
			)}
		</>
	)
}
