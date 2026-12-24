import Link from 'next/link'
import { Logo, Wordmark } from '@/components/global/Logo'
import { GooseLabsCredit } from '@/components/layout/GooseLabsCredit'
import { getCategoriesWithCounts } from '@/lib/quiz/catalog'
import { SITE } from '@/lib/site'

const linkClass = 'cursor-pointer text-sm text-muted-foreground transition-colors hover:text-foreground'

export function Footer() {
	const year = new Date().getFullYear()
	const categories = getCategoriesWithCounts()

	return (
		<footer className='safe-bleed mt-10 bg-muted/30'>
			<div className='container py-6 sm:py-8'>
				<div className='grid grid-cols-1 gap-6 lg:grid-cols-12'>
					<div className='lg:col-span-4'>
						<Link href='/' className='inline-flex cursor-pointer items-center gap-2.5 font-wordmark text-xl'>
							<Logo size={32} />
							<Wordmark />
						</Link>
						<p className='mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground'>
							Психологические и развивающие тесты с честным разбором результата. Бесплатно, без регистрации,
							с PDF и сравнением с другими прошедшими
						</p>
					</div>

					<div className='grid grid-cols-2 gap-x-5 gap-y-6 [overflow-wrap:anywhere] sm:grid-cols-[2fr_0.7fr_1.15fr] lg:col-span-8'>
						<div className='col-span-2 sm:col-span-1'>
							<p className='mb-2 text-sm font-semibold'>Тесты</p>
							<ul className='grid grid-cols-2 content-start gap-x-4 gap-y-1 text-sm'>
								<li>
									<Link href='/tests' className={linkClass}>
										Все тесты
									</Link>
								</li>
								{categories.map(c => (
									<li key={c.id}>
										<Link href={`/tests/category/${c.id}`} className={linkClass}>
											{c.title}
										</Link>
									</li>
								))}
							</ul>
						</div>
						<div>
							<p className='mb-2 text-sm font-semibold'>Проект</p>
							<ul className='grid content-start gap-y-1 text-sm'>
								<li>
									<Link href='/about' className={linkClass}>
										О проекте
									</Link>
								</li>
								<li>
									<Link href='/blog' className={linkClass}>
										Блог
									</Link>
								</li>
								<li>
									<Link href='/contact' className={linkClass}>
										Контакты
									</Link>
								</li>
								<li>
									<Link href='/sitemap' className={linkClass}>
										Карта сайта
									</Link>
								</li>
								<li>
									<a href='/rss.xml' className={linkClass}>
										RSS
									</a>
								</li>
							</ul>
						</div>
						<div>
							<p className='mb-2 text-sm font-semibold'>Документы</p>
							<ul className='grid content-start gap-y-1 text-sm'>
								<li>
									<Link href='/privacy' className={linkClass}>
										Политика конфиденциальности
									</Link>
								</li>
								<li>
									<Link href='/terms' className={linkClass}>
										Условия использования
									</Link>
								</li>
							</ul>
						</div>
					</div>
				</div>

				<p className='mt-6 max-w-3xl text-xs leading-relaxed text-muted-foreground'>
					Тесты на сайте помогают лучше понять себя, но не ставят диагноз и не заменяют консультацию психолога,
					психотерапевта или врача. Финансовые тесты не дают индивидуальных инвестиционных рекомендаций.
				</p>

				<div className='mt-4 flex flex-col items-start justify-between gap-3 text-sm text-muted-foreground sm:flex-row sm:items-center'>
					<span>
						© {year} {SITE.name}. {SITE.domain}
					</span>
					<GooseLabsCredit />
				</div>
			</div>
		</footer>
	)
}
