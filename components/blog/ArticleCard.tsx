import Link from 'next/link'
import type { CSSProperties } from 'react'
import { ArrowRight, Clock3 } from 'lucide-react'
import { cn, formatDescription } from '@/lib/utils'
import { PostCover } from './PostCover'
import styles from './ArticleCard.module.css'

type Props = {
	slug: string
	title: string
	excerpt: string
	date: string
	cover?: string
	category?: { label: string; color: string }
	minutes?: number
	/** Уровень заголовка: на главной карточки стоят под h2 */
	as?: 'h2' | 'h3'
	sizes?: string
	/** Первая карточка на странице блога: обложка видна сразу */
	first?: boolean
	coverClassName?: string
	excerptClassName?: string
}

/** Карточка статьи. При наведении текст приподнимается, снизу открывается полоса цвета рубрики */
export function ArticleCard({
	slug,
	title,
	excerpt,
	date,
	cover,
	category,
	minutes,
	as: Heading = 'h2',
	sizes,
	first,
	coverClassName,
	excerptClassName
}: Props) {
	return (
		<Link
			href={`/blog/${slug}`}
			style={{ '--cat': category?.color ?? 'var(--color-primary)' } as CSSProperties}
			className={cn(
				styles.card,
				'relative flex cursor-pointer flex-col overflow-hidden rounded-3xl border bg-card focus-visible:ring-2 focus-visible:ring-ring'
			)}
		>
			<PostCover
				src={cover}
				date={date}
				category={category}
				sizes={sizes}
				first={first}
				className={cn(styles.cover, coverClassName)}
			/>
			<div className={cn(styles.body, 'relative z-1 min-w-0 flex-1 border-t bg-card p-5 xl:p-6')}>
				{minutes !== undefined && (
					<span className='mb-3 flex items-center gap-1 text-xs text-muted-foreground'>
						<Clock3 className='size-3.5' aria-hidden='true' />
						{minutes} мин<span className='sr-only'> чтения</span>
					</span>
				)}
				<Heading className='text-lg leading-snug text-balance xl:text-xl'>{title}</Heading>
				<p className={cn('mt-3 line-clamp-3 text-sm leading-relaxed text-muted-foreground', excerptClassName)}>
					{formatDescription(excerpt)}
				</p>
			</div>
			<span aria-hidden='true' className={cn(styles.bar, 'px-5 xl:px-6')}>
				Читать статью
				<ArrowRight className='size-5' />
			</span>
		</Link>
	)
}
