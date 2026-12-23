'use client'

import Image from 'next/image'
import { useEffect, useRef, useState } from 'react'
import { cn } from '@/lib/utils'

/**
 * Длинная цепь из семи колец. Геометрия, свет и цвета те же, что у остальных
 * фигур, но рисуется на видеокарте: движение идёт с частотой экрана и не
 * требует файла с кадрами. Без WebGL и при отключённых анимациях остаётся кадр.
 */
const TAU = Math.PI * 2
const LOOP = 5000
const COUNT = 7
const SPACING = 311
const RING = 226
const TUBE = 64
const INK = 9.5 // половина толщины обводки
const VIEW = [1219.8, 414.6] // половина видимой области, совпадает с кадром

const VERTEX = `#version 300 es
layout(location=0) in vec2 angle;
uniform vec3 origin, tangent, side, normal;
uniform vec2 view;
uniform float tube;
out float light;
void main() {
	vec3 rad = vec3(cos(angle.x), sin(angle.x), 0.);
	vec3 n = rad * cos(angle.y) + vec3(0., 0., sin(angle.y));
	vec3 p = rad * ${RING.toFixed(1)} + n * tube;
	vec3 world = origin + tangent * p.x + side * p.y + normal * p.z;
	light = dot(tangent * n.x + side * n.y + normal * n.z, vec3(-.42, -.75, .5));
	gl_Position = vec4(world.x / view.x, -world.y / view.y, -world.z / 1000., 1.);
}`

const FRAGMENT = `#version 300 es
precision highp float;
in float light;
uniform bool ink;
out vec4 color;
void main() {
	float w = fwidth(light) * .75;
	vec3 c = mix(vec3(.718, .753, .792), vec3(.89, .906, .929), smoothstep(-.33 - w, -.33 + w, light));
	c = mix(c, vec3(1.), smoothstep(.04 - w, .04 + w, light));
	color = vec4(ink ? vec3(.067) : c, 1.);
}`

type Vec = [number, number, number]

/** Положение и поворот колец в момент phase: волна идёт вдоль цепи, кольца покачиваются */
function pose(phase: number) {
	const centers: Vec[] = [[0, 0, 0]]
	for (let i = 0; i < COUNT - 1; i++) {
		const a = 0.28 * Math.cos(phase - (i / (COUNT - 1)) * TAU) - 0.055
		const [x, y] = centers[i]
		centers.push([x + SPACING * Math.cos(a), y + SPACING * Math.sin(a), 0])
	}
	const [mx, my] = centers[COUNT - 1]
	return centers.map(([x, y], i) => {
		const next = centers[Math.min(COUNT - 1, i + 1)]
		const prev = centers[Math.max(0, i - 1)]
		const length = Math.hypot(next[0] - prev[0], next[1] - prev[1])
		const tx = (next[0] - prev[0]) / length
		const ty = (next[1] - prev[1]) / length
		const phi = ((i % 2 ? 1 : -1) * Math.PI) / 4 + 0.16 * Math.sin(phase - i * 0.54 + 0.6)
		const cos = Math.cos(phi)
		const sin = Math.sin(phi)
		return {
			origin: [x - mx / 2, y - my / 2, 0] as Vec,
			tangent: [tx, ty, 0] as Vec,
			side: [-ty * cos, tx * cos, sin] as Vec,
			normal: [ty * sin, -tx * sin, cos] as Vec
		}
	})
}

function createRenderer(canvas: HTMLCanvasElement) {
	const gl = canvas.getContext('webgl2', { antialias: true, alpha: true })
	if (!gl) return null
	const program = gl.createProgram()
	for (const [type, source] of [
		[gl.VERTEX_SHADER, VERTEX],
		[gl.FRAGMENT_SHADER, FRAGMENT]
	] as const) {
		const shader = gl.createShader(type)
		if (!shader) return null
		gl.shaderSource(shader, source)
		gl.compileShader(shader)
		gl.attachShader(program, shader)
	}
	gl.linkProgram(program)
	if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null
	gl.useProgram(program)

	const around = 96
	const across = 32
	const angles: number[] = []
	const faces: number[] = []
	for (let i = 0; i <= around; i++)
		for (let j = 0; j <= across; j++) {
			angles.push((i / around) * TAU, (j / across) * TAU)
			if (i < around && j < across) {
				const a = i * (across + 1) + j
				const b = a + across + 1
				faces.push(a, b, a + 1, a + 1, b, b + 1)
			}
		}
	gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
	gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(angles), gl.STATIC_DRAW)
	gl.enableVertexAttribArray(0)
	gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
	gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer())
	gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(faces), gl.STATIC_DRAW)

	const uniform = (name: string) => gl.getUniformLocation(program, name)
	const at = {
		origin: uniform('origin'),
		tangent: uniform('tangent'),
		side: uniform('side'),
		normal: uniform('normal')
	}
	const tube = uniform('tube')
	const ink = uniform('ink')
	gl.uniform2f(uniform('view'), VIEW[0], VIEW[1])
	gl.enable(gl.DEPTH_TEST)
	gl.enable(gl.CULL_FACE)

	return (phase: number) => {
		gl.viewport(0, 0, canvas.width, canvas.height)
		gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
		const rings = pose(phase)
		// Сначала само кольцо, затем чуть более толстая изнанка: она и есть обводка
		for (const outline of [false, true]) {
			gl.uniform1f(tube, TUBE + (outline ? INK : -INK))
			gl.uniform1i(ink, outline ? 1 : 0)
			gl.cullFace(outline ? gl.BACK : gl.FRONT)
			for (const ring of rings) {
				gl.uniform3fv(at.origin, ring.origin)
				gl.uniform3fv(at.tangent, ring.tangent)
				gl.uniform3fv(at.side, ring.side)
				gl.uniform3fv(at.normal, ring.normal)
				gl.drawElements(gl.TRIANGLES, faces.length, gl.UNSIGNED_SHORT, 0)
			}
		}
	}
}

export function Chain({ className }: { className?: string }) {
	const ref = useRef<HTMLCanvasElement>(null)
	const [live, setLive] = useState(false)

	useEffect(() => {
		const canvas = ref.current
		if (!canvas || matchMedia('(prefers-reduced-motion: reduce)').matches) return
		let draw: ReturnType<typeof createRenderer> = null
		let raf = 0
		let last = 0
		let time = 0

		const tick = (now: number) => {
			// После паузы цепь продолжает с того же места, а не прыгает
			time += Math.min(now - last, 100)
			last = now
			draw?.((time / LOOP) * TAU)
			raf = requestAnimationFrame(tick)
		}
		const stop = () => {
			cancelAnimationFrame(raf)
			raf = 0
		}
		const resize = new ResizeObserver(() => {
			const ratio = Math.min(devicePixelRatio, 2)
			canvas.width = Math.round(canvas.offsetWidth * ratio)
			canvas.height = Math.round(canvas.offsetHeight * ratio)
			draw?.((time / LOOP) * TAU)
		})
		const visible = new IntersectionObserver(([entry]) => {
			if (!entry.isIntersecting) return stop()
			if (raf) return
			if (!draw) {
				draw = createRenderer(canvas)
				if (!draw) return
				resize.observe(canvas)
				setLive(true)
			}
			last = performance.now()
			raf = requestAnimationFrame(tick)
		})
		const lost = () => {
			stop()
			visible.disconnect()
			setLive(false)
		}
		canvas.addEventListener('webglcontextlost', lost)
		visible.observe(canvas)
		return () => {
			stop()
			visible.disconnect()
			resize.disconnect()
			canvas.removeEventListener('webglcontextlost', lost)
		}
	}, [])

	return (
		<span aria-hidden='true' className={cn('pointer-events-none block', className)}>
			<Image
				src='/images/figures/chain-long-still.webp'
				alt=''
				width={1200}
				height={408}
				unoptimized
				className={cn('h-auto w-full max-w-none', live && 'invisible')}
			/>
			<canvas ref={ref} data-chain className={cn('absolute inset-0 size-full', !live && 'invisible')} />
		</span>
	)
}
