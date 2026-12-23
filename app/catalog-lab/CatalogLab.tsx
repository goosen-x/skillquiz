'use client'

import { useState } from 'react'
import { Clock3 } from 'lucide-react'
import { ToggleGroup, ToggleGroupItem } from '@/components/gooseui/toggle-group'
import {
	CatalogToolbar,
	CatalogResults,
	SORTS,
	useCatalog
} from '@/components/quiz/Catalog'
import type { QuizCard } from '@/lib/quiz/catalog'
import styles from './CatalogLab.module.css'

const variants = [
	{ id: 'separate', name: 'Раздельные поля' },
	{ id: 'joined', name: 'Единая панель' },
	{ id: 'minimal', name: 'Без рамок' },
	{ id: 'direct', name: 'Быстрая сортировка' },
	{ id: 'contrast', name: 'Контрастная панель' }
] as const

export function CatalogLab({ cards }: { cards: QuizCard[] }) {
	const [selected, setSelected] = useState('all')
	const controls = useCatalog(cards)
	const all = selected === 'all'

	return (
		<>
			<div className='mb-8 flex flex-wrap items-center justify-between gap-4'>
				<h1 className='text-2xl sm:text-3xl'>Панель каталога</h1>
				<ToggleGroup
					type='single'
					value={selected}
					onValueChange={setSelected}
					aria-label='Показать варианты'
				>
					<ToggleGroupItem value='all'>Все</ToggleGroupItem>
					{variants.map(({ id, name }, index) => (
						<ToggleGroupItem
							key={id}
							value={id}
							aria-label={`Вариант ${index + 1}. ${name}`}
						>
							{index + 1}
						</ToggleGroupItem>
					))}
				</ToggleGroup>
			</div>
			<div
				className={
					all
						? 'space-y-7'
						: 'z-30 bg-background/95 py-2 backdrop-blur-xl sm:sticky sm:top-[var(--chrome-h,4rem)]'
				}
			>
				{variants.map(
					({ id, name }, index) =>
						(all || selected === id) && (
							<section key={id} aria-label={name} data-variant={id}>
								{all && (
									<h2 className='mb-2.5 flex items-center gap-2 font-sans text-sm font-medium tracking-normal'>
										<span className='font-semibold text-muted-foreground'>
											0{index + 1}
										</span>
										{name}
									</h2>
								)}
								<CatalogToolbar
									controls={controls}
									className={styles.bar}
									countFirst={id === 'joined' || id === 'minimal'}
									placeholder={
										id === 'direct'
											? 'Поиск'
											: id === 'joined' || id === 'minimal'
												? 'Найти тест'
												: undefined
									}
									sortControl={
										id === 'direct' ? (
											<ToggleGroup
												type='single'
												variant='ghost'
												spacing={1}
												value={controls.sort}
												onValueChange={value =>
													controls.setSort(value as keyof typeof SORTS)
												}
												aria-label='Сортировка'
												className={styles.choices}
											>
												<ToggleGroupItem value='default'>
													По умолчанию
												</ToggleGroupItem>
												<ToggleGroupItem value='alpha' aria-label={SORTS.alpha}>
													А–Я
												</ToggleGroupItem>
												<ToggleGroupItem value='short' aria-label={SORTS.short}>
													<Clock3 aria-hidden /> Короткие
												</ToggleGroupItem>
											</ToggleGroup>
										) : undefined
									}
								/>
							</section>
						)
				)}
			</div>
			<CatalogResults found={controls.found} view={controls.view} />
		</>
	)
}
