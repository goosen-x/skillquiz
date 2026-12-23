import Image from 'next/image'

/** Знак SkillQuiz: белая спираль на жёлтом. Тот же файл в фавиконках, OG-картинках и PDF */
export function Logo({ size = 32, className = '' }: { size?: number; className?: string }) {
	return <Image src='/favicon-120x120.png' alt='' width={size} height={size} unoptimized className={className} />
}

/** Цвет названия зависит только от светлой или тёмной темы. */
export function Wordmark() {
	return (
		<span className='text-foreground'>
			Skill<span className='dark:text-[#FFBE00]'>Quiz</span>
		</span>
	)
}
