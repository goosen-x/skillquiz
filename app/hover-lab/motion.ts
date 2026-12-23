export const size = 288
export const columns = 13

export const variants = [
	{ name: 'Реверс', hint: 'Поворачивается и повторяет тот же путь назад.' },
	{
		name: 'Пружина',
		hint: 'Резво поворачивается, чуть проскакивает и мягко встаёт на место.'
	},
	{
		name: 'Полный оборот',
		hint: 'Вращается непрерывно. При уходе мыши завершает оборот вперёд.'
	},
	{ name: 'Маятник', hint: 'Покачивается в обе стороны и плавно затихает.' },
	{
		name: 'За курсором',
		hint: 'Следует за мышью по горизонтали и возвращается в центр.'
	}
]

export type Sheet = { image: ImageBitmap; count: number }

// Position is measured in turns. Negative positions read frames from the end.
export function createPlayer(
	canvas: HTMLCanvasElement,
	sheet: Sheet,
	variant: number
) {
	const ctx = canvas.getContext('2d')!
	let position = 0,
		speed = 0,
		pointer = 0.7,
		elapsed = 0
	let start = 0,
		target = 0,
		last = 0,
		raf = 0
	let active = false,
		previousFrame = -1

	function paint() {
		const frame =
			((Math.round(position * sheet.count) % sheet.count) + sheet.count) %
			sheet.count
		if (previousFrame === frame) return
		previousFrame = frame
		ctx.clearRect(0, 0, size, size)
		ctx.drawImage(
			sheet.image,
			(frame % columns) * size,
			Math.floor(frame / columns) * size,
			size,
			size,
			0,
			0,
			size,
			size
		)
	}

	function tick(now: number) {
		const dt = Math.min((now - last) / 1000, 0.04)
		last = now
		elapsed += dt
		raf = 0
		if (variant === 0 || (variant === 2 && !active)) {
			const duration =
				variant === 0
					? Math.max(0.18, Math.abs(target - start) * 2.1)
					: 0.35 + (target - start) * 0.75
			const t = Math.min(1, elapsed / duration)
			position = start + (target - start) * (t * t * (3 - 2 * t))
			if (t < 1) raf = requestAnimationFrame(tick)
		} else if (variant === 2) {
			position += dt * 0.32
			raf = requestAnimationFrame(tick)
		} else {
			const goal = !active
				? 0
				: variant === 1
					? 0.31
					: variant === 3
						? 0.18 * Math.sin(elapsed * 4.6)
						: pointer * 0.36
			const stiffness = variant === 1 ? 220 : 145
			const damping = variant === 1 ? 13 : variant === 3 ? 16 : 23
			// Short integration steps keep the spring stable on slower displays.
			for (let rest = dt; rest > 0; rest -= 1 / 120) {
				const step = Math.min(rest, 1 / 120)
				speed += ((goal - position) * stiffness - speed * damping) * step
				position += speed * step
			}
			if (
				(active && variant === 3) ||
				Math.abs(goal - position) > 0.0005 ||
				Math.abs(speed) > 0.005
			) {
				raf = requestAnimationFrame(tick)
			} else position = goal
		}
		paint()
	}

	function wake() {
		if (raf) return
		last = performance.now()
		raf = requestAnimationFrame(tick)
	}

	paint()
	return {
		setActive(next: boolean) {
			if (next === active) return
			active = next
			elapsed = 0
			start = position
			target = variant === 2 ? Math.ceil(position) : active ? 0.38 : 0
			wake()
		},
		move(value: number) {
			pointer = value
			if (active && variant === 4) wake()
		},
		stop() {
			cancelAnimationFrame(raf)
		}
	}
}
