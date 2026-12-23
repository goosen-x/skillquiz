import Image from 'next/image'
import { BookOpen } from 'lucide-react'
import { cn } from '@/lib/utils'

type Props = {
	src?: string
	className?: string
	sizes?: string
}

export function PostCover({
	src,
	className,
	sizes = '(min-width: 80rem) 28rem, (min-width: 48rem) 45vw, 100vw'
}: Props) {
	return (
		<div
			aria-hidden='true'
			className={cn(
				'relative grid aspect-video w-full shrink-0 place-items-center overflow-hidden bg-muted',
				className
			)}
		>
			{src ? (
				<Image src={src} alt='' fill sizes={sizes} className='object-cover' />
			) : (
				<BookOpen className='size-12 text-muted-foreground' />
			)}
		</div>
	)
}
