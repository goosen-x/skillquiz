import sharp from 'sharp'

// The hover spring uses only part of a turn, including overshoot on both ends.
const size = 288
for (const figure of [
	'trefoil',
	'wave',
	'links',
	'star',
	'knot',
	'infinity',
	'curl'
]) {
	const path = 'public/images/figures/' + figure
	const { data, info } = await sharp(path + '.webp', { animated: true })
		.resize({ width: size })
		.ensureAlpha()
		.raw()
		.toBuffer({ resolveWithObject: true })
	if (info.pages !== 125) throw Error('Unexpected frame count for ' + figure)
	const width = size * 8
	const sheet = Buffer.alloc(width * width * 4)
	for (let i = 0; i < 64; i++) {
		const frame = (i - 12 + info.pages) % info.pages
		for (let row = 0; row < size; row++) {
			const start = (frame * size + row) * size * 4
			const dest = (Math.floor(i / 8) * size + row) * width + (i % 8) * size
			data.copy(sheet, dest * 4, start, start + size * 4)
		}
	}
	const image = sharp(sheet, { raw: { width, height: width, channels: 4 } })
	await image.clone().webp({ quality: 88 }).toFile(path + '-spring.webp')
	await image.clone().avif({ quality: 60 }).toFile(path + '-spring.avif')
}
