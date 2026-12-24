import type { ReactNode } from 'react'
import type { Cube, Figure, FigureShape } from '@/lib/quiz/figures'

const INK = '#0a0a0a'
const FILLS = ['#ffffff', '#9ce6c3', INK] as const
const STROKE = { stroke: INK, strokeWidth: 4, strokeLinejoin: 'round' } as const

function Shape({ shape }: { shape: FigureShape }) {
	const { kind, size: s, x, y, turn } = shape
	const fill = FILLS[shape.fill]
	const h = s / 2
	const points = (list: number[][]) => (
		<polygon points={list.map(p => p.join(',')).join(' ')} fill={fill} {...STROKE} />
	)
	let body: ReactNode
	switch (kind) {
		case 'circle':
			body = <circle r={h} fill={fill} {...STROKE} />
			break
		case 'square':
			body = <rect x={-h} y={-h} width={s} height={s} fill={fill} {...STROKE} />
			break
		case 'triangle':
			body = points([[0, -h], [h, h * 0.8], [-h, h * 0.8]])
			break
		case 'diamond':
			body = points([[0, -h * 1.15], [h * 1.15, 0], [0, h * 1.15], [-h * 1.15, 0]])
			break
		case 'cross': {
			const a = h / 3
			body = points([[-a, -h], [a, -h], [a, -a], [h, -a], [h, a], [a, a], [a, h], [-a, h], [-a, a], [-h, a], [-h, -a], [-a, -a]])
			break
		}
		case 'arrow':
			body = points([[0, -h], [h * 0.65, -h * 0.1], [h * 0.22, -h * 0.1], [h * 0.22, h], [-h * 0.22, h], [-h * 0.22, -h * 0.1], [-h * 0.65, -h * 0.1]])
			break
		case 'line':
			body = <line y1={-h} y2={h} stroke={INK} strokeWidth={5} strokeLinecap='round' />
			break
	}
	return <g transform={`translate(${x} ${y}) rotate(${turn})`}>{body}</g>
}

const Cell = ({ shapes }: { shapes: FigureShape[] }) => shapes.map((s, i) => <Shape key={i} shape={s} />)

const GAP = 10
const SIDE = 300 + GAP * 2

function Matrix({ cells }: { cells: FigureShape[][] }) {
	return Array.from({ length: 9 }, (_, i) => (
		<g key={i} transform={`translate(${(i % 3) * (100 + GAP)} ${Math.floor(i / 3) * (100 + GAP)})`}>
			<rect x='1.5' y='1.5' width='97' height='97' rx='14' fill='#ffffff' stroke={INK} strokeWidth='3' strokeDasharray={i === 8 ? '7 6' : undefined} />
			{i < 8 ? (
				<Cell shapes={cells[i]} />
			) : (
				<text x='50' y='52' textAnchor='middle' dominantBaseline='central' fontSize='52' fontWeight='600' fill={INK}>
					?
				</text>
			)}
		</g>
	))
}

const COS = Math.cos(Math.PI / 6)
/** Точка пространства на экране: изометрия, смотрим со стороны +x, +y, +z */
const project = ([x, y, z]: number[]) => [(x - y) * COS, (x + y) / 2 - z]

function Cubes({ cubes }: { cubes: Cube[] }) {
	const corners = cubes.flatMap(([x, y, z]) =>
		[0, 1].flatMap(a => [0, 1].flatMap(b => [0, 1].map(c => project([x + a, y + b, z + c]))))
	)
	const [[cx, w], [cy, h]] = [0, 1].map(i => {
		const [lo, hi] = [Math.min(...corners.map(p => p[i])), Math.max(...corners.map(p => p[i]))]
		return [(lo + hi) / 2, hi - lo]
	})
	// Фигура занимает поле целиком, но маленькие не раздуваем
	const scale = 92 / Math.max(w, h, 4.6)
	const face = (list: number[][], fill: string) => (
		<polygon
			points={list.map(project).map(([x, y]) => `${(50 + (x - cx) * scale).toFixed(2)},${(50 + (y - cy) * scale).toFixed(2)}`).join(' ')}
			fill={fill}
			stroke={INK}
			strokeWidth='1.6'
			strokeLinejoin='round'
		/>
	)
	return [...cubes]
		.sort((a, b) => a[0] + a[1] + a[2] - (b[0] + b[1] + b[2]))
		.map(([x, y, z]) => (
			<g key={`${x}${y}${z}`}>
				{face([[x, y, z + 1], [x + 1, y, z + 1], [x + 1, y + 1, z + 1], [x, y + 1, z + 1]], '#ffffff')}
				{face([[x + 1, y, z], [x + 1, y + 1, z], [x + 1, y + 1, z + 1], [x + 1, y, z + 1]], '#5fc795')}
				{face([[x, y + 1, z], [x + 1, y + 1, z], [x + 1, y + 1, z + 1], [x, y + 1, z + 1]], '#9ce6c3')}
			</g>
		))
}

function Flat({ cells, turn }: { cells: [number, number][]; turn: number }) {
	const u = 19
	const w = (Math.max(...cells.map(c => c[0])) + 1) * u
	const h = (Math.max(...cells.map(c => c[1])) + 1) * u
	return (
		<g transform={`translate(50 50) rotate(${turn}) translate(${-w / 2} ${-h / 2})`}>
			{cells.map(([x, y]) => (
				<rect key={`${x}${y}`} x={x * u} y={y * u} width={u} height={u} fill={FILLS[1]} stroke={INK} strokeWidth='2' strokeLinejoin='round' />
			))}
		</g>
	)
}

/** Рисунок к заданию. Поле всегда белое, чтобы в тёмной теме чёрные линии были видны */
export function FigureView({ figure, label, className }: { figure: Figure; label: string; className?: string }) {
	const side = figure.type === 'matrix' ? SIDE : 100
	return (
		<svg viewBox={`0 0 ${side} ${side}`} role='img' aria-label={label} className={className}>
			{figure.type === 'matrix' && <Matrix cells={figure.cells} />}
			{figure.type === 'cell' && <Cell shapes={figure.shapes} />}
			{figure.type === 'flat' && <Flat cells={figure.cells} turn={figure.turn} />}
			{figure.type === 'cubes' && <Cubes cubes={figure.cubes} />}
		</svg>
	)
}
