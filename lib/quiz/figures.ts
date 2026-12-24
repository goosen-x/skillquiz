/**
 * Рисунки к заданиям. Фигура описана данными и рисуется кодом
 * (components/quiz/FigureView.tsx), поэтому картинок в public нет,
 * а правильность вариантов проверяется тестом (test/quiz/iq.test.ts).
 */

export type ShapeKind =
	| 'circle'
	| 'square'
	| 'triangle'
	| 'diamond'
	| 'cross'
	| 'arrow'
	| 'line'

/** Деталь внутри клетки 100 × 100 */
export interface FigureShape {
	kind: ShapeKind
	/** 0 белая, 1 цветная, 2 чёрная */
	fill: 0 | 1 | 2
	size: number
	x: number
	y: number
	/** Поворот по часовой стрелке, градусы */
	turn: number
}

export type Cell2 = [number, number]
export type Cube = [number, number, number]

export type Figure =
	/** Одна клетка матрицы */
	| { type: 'cell'; shapes: FigureShape[] }
	/** Матрица 3 × 3: восемь клеток, девятая со знаком вопроса */
	| { type: 'matrix'; cells: FigureShape[][] }
	/** Плоская фигура из квадратов */
	| { type: 'flat'; cells: Cell2[]; turn: number }
	/** Объёмная фигура из кубиков */
	| { type: 'cubes'; cubes: Cube[] }

/** Поворот фигуры из кубиков: «xxz» значит дважды вокруг x, потом вокруг z, каждый раз на 90° */
export function rotateCubes(cubes: Cube[], path: string): Cube[] {
	let out = cubes
	for (const axis of path) {
		out = out.map(([x, y, z]): Cube =>
			axis === 'x' ? [x, -z, y] : axis === 'y' ? [z, y, -x] : [-y, x, z]
		)
	}
	return toOrigin(out)
}

/** Зеркальное отражение: такую фигуру нельзя получить поворотом */
export function mirrorCubes(cubes: Cube[]): Cube[] {
	return toOrigin(cubes.map(([x, y, z]): Cube => [-x, y, z]))
}

export function mirrorCells(cells: Cell2[]): Cell2[] {
	const max = Math.max(...cells.map(c => c[0]))
	return cells.map(([x, y]): Cell2 => [max - x, y])
}

function toOrigin(cubes: Cube[]): Cube[] {
	const min = [0, 1, 2].map(i => Math.min(...cubes.map(c => c[i])))
	return cubes.map(([x, y, z]): Cube => [x - min[0], y - min[1], z - min[2]])
}
