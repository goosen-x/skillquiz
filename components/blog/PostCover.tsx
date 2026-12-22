import { BookOpen } from 'lucide-react'
import { CardPattern } from '@/components/ui/card-pattern'
import { Spiral } from '@/components/global/Spiral'
import { QUIZ_ICONS } from '@/lib/quiz/quiz-icons'
import type { Post } from '@/lib/types/post'
import { cn } from '@/lib/utils'

/** Обложка статьи: спираль и иконки первых тестов из статьи. Размер задаёт className */
export function PostCover({ post, className }: { post: Pick<Post, 'slug' | 'tests'>; className?: string }) {
	const icons = post.tests.slice(0, 3).map(t => QUIZ_ICONS[t] ?? BookOpen)
	const variant = [...post.slug].reduce((n, ch) => n + ch.charCodeAt(0), 0)
	return (
		<div aria-hidden='true' className={cn('relative isolate overflow-hidden bg-[#FFBE00] text-neutral-950', className)}>
			<div className='absolute inset-0 -z-10 opacity-[0.14] [&_svg]:w-full [&_svg]:right-0'>
				<CardPattern variant={variant} uid={`cover-${post.slug}`} />
			</div>
			<Spiral className='right-[4%] -z-10 h-[96%]' />
			<div className='absolute bottom-[12%] left-[6%] flex items-end'>
				{icons.map((Icon, i) => (
					<span
						key={i}
						className={cn(
							'grid place-items-center rounded-2xl border-[3px] border-neutral-950 [corner-shape:squircle]',
							i === 0 ? 'z-10 h-20 w-20 bg-white' : '-ml-3 h-14 w-14 bg-[#FFBE00]'
						)}
					>
						<Icon className={i === 0 ? 'h-10 w-10' : 'h-7 w-7'} strokeWidth={2} />
					</span>
				))}
			</div>
		</div>
	)
}
