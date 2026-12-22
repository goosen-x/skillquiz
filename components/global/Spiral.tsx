import Image from 'next/image'
import { cn } from '@/lib/utils'

/** Спираль со знака, свисает с верхнего края блока. Размер задаёт className (ширина или высота) */
export function Spiral({ className }: { className?: string }) {
	return (
		<span aria-hidden='true' className={cn('pointer-events-none absolute top-0 aspect-[991/1200]', className)}>
			<Image src='/images/spiral.svg' alt='' fill priority unoptimized />
		</span>
	)
}
