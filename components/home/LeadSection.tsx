import Image from 'next/image'
import { TelegramIcon } from '@/components/ui/social-icons'
import { BRAND_YELLOW } from '@/lib/quiz/category-ui'
import { SITE } from '@/lib/site'
import { LeadForm } from './LeadForm'

/** Заявка на разработку теста или квиза под заказ */
export function LeadSection() {
	return (
		<section id='lead' className='container py-12 sm:py-16' aria-labelledby='lead-title'>
			<div
				style={{ backgroundColor: BRAND_YELLOW }}
				className='grid gap-8 overflow-hidden rounded-3xl border border-neutral-950 p-6 text-neutral-950 sm:p-9 lg:grid-cols-2 lg:gap-12'
			>
				<div className='relative flex flex-col items-start'>
					<h2 id='lead-title' className='text-3xl leading-tight text-balance sm:text-4xl lg:text-5xl'>
						Разработаем тест или квиз для вас
					</h2>
					<p className='mt-5 max-w-md text-lg leading-relaxed'>
						SkillQuiz сделала студия GooseLabs. Соберём такой же тест для вашего сайта: с вопросами, подсчётом
						результата и вашим оформлением
					</p>
					<a
						href={SITE.telegram}
						target='_blank'
						rel='noopener noreferrer'
						className='control-hover relative z-1 mt-6 inline-flex items-center gap-2 rounded-[var(--radius)] border border-neutral-950 bg-white px-5 py-2.5 font-semibold'
					>
						<TelegramIcon className='size-5' />
						Написать в Telegram
					</a>
					<Image
						src='/images/figures/bloom-still.webp'
						alt=''
						width={288}
						height={288}
						unoptimized
						className='pointer-events-none absolute -right-28 -bottom-24 hidden size-64 xl:block'
					/>
				</div>
				<div className='relative flex min-h-[24.5rem] flex-col rounded-3xl border border-neutral-950 bg-white p-5 sm:p-7'>
					<LeadForm />
				</div>
			</div>
		</section>
	)
}
