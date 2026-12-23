'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { Clock3, Search, X } from 'lucide-react'
import { Badge } from '@/components/gooseui/badge'
import { Button } from '@/components/gooseui/button'
import { MasonryGrid, masonryRef } from '@/components/gooseui/masonry-grid'
import { Input } from '@/components/gooseui/input'
import type { CategoryId } from '@/lib/quiz/categories'
import type { Post } from '@/lib/types/post'
import { cn, formatDescription } from '@/lib/utils'
import { PostCover } from './PostCover'
import styles from './BlogListing.module.css'

type ListItem = Pick<
	Post,
	'slug' | 'title' | 'excerpt' | 'date' | 'coverImage'
> & {
	category?: CategoryId
	dateLabel: string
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
						className='h-12 rounded-2xl border-border bg-card px-12 dark:bg-card [&::-webkit-search-cancel-button]:hidden'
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
							style={{ backgroundColor: color }}
							className='h-10 rounded-2xl border border-transparent px-2 text-neutral-950 shadow-none hover:brightness-95 aria-pressed:border-neutral-950 xl:h-12 xl:px-3 dark:aria-pressed:outline-2 dark:aria-pressed:outline-foreground'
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
						className='mt-4 rounded-full'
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
					{results.map(post => (
						<PostCard
							key={post.slug}
							post={post}
							category={categories.find(c => c.id === post.category)}
						/>
					))}
				</MasonryGrid>
			)}
		</>
	)
}

function PostCard({ post, category }: { post: ListItem; category?: Category }) {
	return (
		<Link
			href={`/blog/${post.slug}`}
			className='group flex cursor-pointer flex-col overflow-hidden rounded-3xl border bg-card transition-colors hover:bg-primary/20 focus-visible:ring-2 focus-visible:ring-ring'
		>
			<PostCover
				src={post.coverImage}
				sizes='(min-width: 90rem) 27.5rem, (min-width: 64rem) calc((100vw - 7rem) / 3), (min-width: 40rem) calc(50vw - 2.25rem), calc(100vw - 2rem)'
				className={cn(styles.cover, 'border-b')}
			/>
			<div className='@container min-w-0 p-4 xl:p-5'>
				<div className='flex flex-wrap items-center gap-2 text-xs text-muted-foreground @min-[20rem]:gap-x-3'>
					{category && (
						<Badge
							className='px-2 py-1 text-neutral-950 @min-[20rem]:px-2.5'
							style={{ backgroundColor: category.color }}
						>
							{category.label}
						</Badge>
					)}
					<div className='flex items-center gap-2 @min-[20rem]:gap-3'>
						<time dateTime={post.date}>
							<span className='@max-[18rem]:hidden'>{post.dateLabel}</span>
							<span className='@min-[18rem]:hidden'>
								{post.date.split('-').reverse().join('.')}
							</span>
						</time>
						<span className='inline-flex items-center gap-1 whitespace-nowrap'>
							<Clock3 className='size-3.5' aria-hidden='true' />
							{post.minutes} мин<span className='sr-only'> чтения</span>
						</span>
					</div>
				</div>
				<h2 className='mt-3 text-lg leading-tight text-balance group-hover:underline group-hover:decoration-primary group-hover:decoration-[0.1875rem] group-hover:underline-offset-4 xl:text-xl'>
					{post.title}
				</h2>
				<p
					className={cn(
						styles.summary,
						'mt-2 line-clamp-2 text-sm leading-normal text-muted-foreground'
					)}
				>
					{formatDescription(post.excerpt)}
				</p>
			</div>
		</Link>
	)
}
