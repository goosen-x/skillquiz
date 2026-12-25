import Image from 'next/image'
import { BookOpen } from 'lucide-react'
import { Badge } from '@/components/gooseui/badge'
import { cn, formatDate } from '@/lib/utils'

type Props = {
	src?: string
	className?: string
	sizes?: string
	/** Обложка на первом экране: грузится сразу и раньше остальных картинок */
	first?: boolean
	date?: string
	category?: { label: string; color: string }
}

export function PostCover({
	src,
	className,
	date,
	category,
	first = false,
	sizes = '(min-width: 80rem) 28rem, (min-width: 48rem) 45vw, 100vw'
}: Props) {
	return (
		<div
			className={cn(
				'relative grid aspect-video w-full shrink-0 place-items-center overflow-hidden bg-muted',
				className
			)}
		>
			{src ? (
				<Image
					src={src}
					alt=''
					fill
					sizes={sizes}
					className='object-cover'
					{...(first && { loading: 'eager', fetchPriority: 'high' })}
				/>
			) : (
				<BookOpen
					aria-hidden='true'
					className='size-12 text-muted-foreground'
				/>
			)}
			{(category || date) && (
				<div className='absolute inset-x-3 bottom-3 flex flex-wrap items-center gap-2'>
					{category && (
						<Badge
							className='border-neutral-950 px-2.5 py-0.5 text-neutral-950'
							style={{ backgroundColor: category.color }}
						>
							{category.label}
						</Badge>
					)}
					{date && (
						<Badge className='ms-auto border-neutral-950 bg-card px-2.5 py-0.5 text-card-foreground'>
							<time dateTime={date}>{formatDate(date, 'ru-RU')}</time>
						</Badge>
					)}
				</div>
			)}
		</div>
	)
}
