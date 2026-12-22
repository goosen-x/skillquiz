import type { Metadata } from 'next'
import { Breadcrumbs } from '@/components/seo/Breadcrumbs'
import { JsonLd } from '@/components/seo/JsonLd'
import { CategoryHero } from '@/components/quiz/CategoryHero'
import { CatalogText, faqJsonLd } from '@/components/quiz/CatalogText'
import { Catalog } from '@/components/quiz/Catalog'
import { getCards } from '@/lib/quiz/catalog'
import { SITE } from '@/lib/site'
import { testsLabel } from '@/lib/utils/pluralize'

const TITLE = 'Все психологические тесты онлайн бесплатно: каталог'
const DESCRIPTION =
	'Каталог бесплатных тестов: личность и темперамент, стресс и эмоции, отношения, карьера, мышление, привычки и финансы. Подробный разбор, PDF, без регистрации.'

export const metadata: Metadata = {
	title: TITLE,
	description: DESCRIPTION,
	alternates: { canonical: '/tests' },
	openGraph: { url: `${SITE.url}/tests`, title: TITLE, description: DESCRIPTION }
}

const ABOUT = [
	'Если пришли без конкретного вопроса, начните с теста на тип темперамента или на тип личности. Первый займёт четыре минуты, второй девять, зато даст подробный портрет по пяти чертам.',
	'Если вопрос есть, идите от него. Плохо спите и срываетесь на близких: тесты на стресс и тревожность. Ссоритесь по кругу: тип привязанности и поведение в конфликте. Думаете уволиться: мотивация к работе и баланс работы и жизни.',
	'За один раз лучше проходить не больше двух-трёх тестов. Потом отвечаешь уже на автомате, и результат получается случайным.'
]

const FAQ = [
	{
		q: 'Нужно ли регистрироваться или платить за расшифровку?',
		a: 'Нет. Результат с разбором открывается сразу после последнего вопроса, бесплатно и целиком. Имя, почту и телефон сайт не спрашивает.'
	},
	{
		q: 'Сколько времени занимает один тест?',
		a: 'От трёх до девяти минут. Число вопросов и время указаны на карточке. Если закрыть вкладку, прогресс сохранится на этом устройстве.'
	},
	{
		q: 'Кто составил тесты?',
		a: 'Редакция SkillQuiz, по мотивам известных психологических моделей. На странице каждого теста есть раздел «Как считается результат», где написано, на что он опирается и чего не умеет.'
	},
	{
		q: 'Можно ли проходить тест повторно?',
		a: 'Да, сколько угодно. У каждого прохождения своя ссылка, поэтому результаты удобно сохранить и сравнить через месяц.'
	}
]

export default function TestsPage() {
	const cards = getCards()
	return (
		<main>
			<JsonLd
				data={[
					{
						'@context': 'https://schema.org',
						'@type': 'CollectionPage',
						name: TITLE,
						description: DESCRIPTION,
						url: `${SITE.url}/tests`,
						isPartOf: { '@id': `${SITE.url}#website` },
						mainEntity: {
							'@type': 'ItemList',
							numberOfItems: cards.length,
							itemListElement: cards.map((c, i) => ({
								'@type': 'ListItem',
								position: i + 1,
								url: `${SITE.url}/tests/${c.slug}`,
								name: c.title
							}))
						}
					},
					faqJsonLd(FAQ)
				]}
			/>
			<Breadcrumbs
				items={[
					{ name: 'Главная', url: '/' },
					{ name: 'Тесты', url: '/tests' }
				]}
			/>
			<div className='container pb-12'>
				<CategoryHero
					heading='Все тесты'
					description={`${testsLabel(cards.length)} о личности, эмоциях, отношениях, работе и деньгах. Каждый заканчивается разбором с диаграммой, сильными сторонами и советами.`}
				/>
				<div className='mt-8'>
					<Catalog cards={cards} />
				</div>
				<CatalogText heading='Как выбрать тест' paragraphs={ABOUT} faq={FAQ} slugs={cards.map(c => c.slug)} />
			</div>
		</main>
	)
}
