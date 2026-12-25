import type { TypologyQuiz } from '@/lib/quiz/types'

/** Сравнение типов по признакам. На узком экране таблица листается вбок, первый столбец на месте */
export function TypesCompareTable({ quiz }: { quiz: TypologyQuiz }) {
	const compare = quiz.typesCompare
	if (!compare) return null
	const types = Object.entries(quiz.types)
	return (
		<div className='mt-10'>
			<h3 id='types-compare' className='text-xl'>
				{compare.title}
			</h3>
			<div
				role='region'
				aria-labelledby='types-compare'
				tabIndex={0}
				className='mt-4 overflow-x-auto rounded-2xl border border-border'
			>
				<table className='w-full min-w-[44rem] border-collapse text-left text-[0.9375rem] leading-snug'>
					<thead>
						<tr className='bg-muted'>
							<th scope='col' className='sticky left-0 bg-muted p-3 font-semibold'>
								Признак
							</th>
							{types.map(([id, t]) => (
								<th key={id} scope='col' className='p-3 font-semibold'>
									{t.title}
								</th>
							))}
						</tr>
					</thead>
					<tbody>
						{compare.rows.map(row => (
							<tr key={row.label} className='border-t border-border'>
								<th scope='row' className='sticky left-0 bg-background p-3 font-semibold'>
									{row.label}
								</th>
								{types.map(([id]) => (
									<td key={id} className='p-3 align-top'>
										{row.values[id]}
									</td>
								))}
							</tr>
						))}
					</tbody>
				</table>
			</div>
		</div>
	)
}
