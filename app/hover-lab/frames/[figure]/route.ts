import sharp from 'sharp'
import { CATEGORY_UI } from '@/lib/quiz/category-ui'
import { columns, size } from '../../motion'

// Pack the existing animation into a single sheet for random access in the lab.
export async function GET(
	_request: Request,
	{ params }: { params: Promise<{ figure: string }> }
) {
	const { figure } = await params
	if (
		process.env.NODE_ENV !== 'development' ||
		!Object.values(CATEGORY_UI).some(ui => ui.figure === figure)
	) {
		return new Response(null, { status: 404 })
	}

	const { data, info } = await sharp(`public/images/figures/${figure}.webp`, {
		animated: true
	})
		.resize({ width: size })
		.ensureAlpha()
		.raw()
		.toBuffer({ resolveWithObject: true })
	const count = info.pages ?? 1
	const width = columns * size
	const height = Math.ceil(count / columns) * size
	const sheet = Buffer.alloc(width * height * 4)
	for (let frame = 0; frame < count; frame++) {
		const x = (frame % columns) * size
		const y = Math.floor(frame / columns) * size
		for (let row = 0; row < size; row++) {
			const start = (frame * size + row) * size * 4
			data.copy(sheet, ((y + row) * width + x) * 4, start, start + size * 4)
		}
	}
	const webp = await sharp(sheet, { raw: { width, height, channels: 4 } })
		.webp({ quality: 88, effort: 1 })
		.toBuffer()
	return new Response(new Uint8Array(webp), {
		headers: {
			'Content-Type': 'image/webp',
			'Cache-Control': 'private, max-age=3600',
			'X-Frames': String(count)
		}
	})
}
