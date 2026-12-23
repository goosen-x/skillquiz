import {
	existsSync,
	mkdirSync,
	readFileSync,
	unlinkSync,
	writeFileSync
} from 'node:fs'
import { remark } from 'remark'
import gfm from 'remark-gfm'
import { visit } from 'unist-util-visit'
import sharp from 'sharp'
import { getAllPosts, parsePost } from '../lib/api'
import { getQuiz } from '../lib/quiz/catalog'
import { CATEGORY_UI, PAPER } from '../lib/quiz/category-ui'
import type { Post } from '../lib/types/post'

const validSlug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const today = new Intl.DateTimeFormat('sv-SE', {
	timeZone: 'Europe/Moscow'
}).format(new Date())
const coverPath = (slug: string) => `/images/blog/${slug}-collage.webp`

function checkDate(value: string) {
	return (
		/^\d{4}-\d{2}-\d{2}$/.test(value) &&
		Number.isFinite(Date.parse(value)) &&
		new Date(value).toISOString().slice(0, 10) === value &&
		value <= today
	)
}

function checkPost(post: Post, posts: Post[]) {
	const { slug, title, excerpt, date, updated, content, tests, coverImage } =
		post
	const errors: string[] = []
	if (!validSlug.test(slug)) errors.push('Некорректный slug')
	if (
		!title.trim() ||
		!excerpt.trim() ||
		/TODO/.test(title + excerpt + content)
	)
		errors.push('Заполните заголовок, анонс и текст')
	if (
		posts.some(
			p =>
				p.slug !== slug &&
				p.title.trim().toLowerCase() === title.trim().toLowerCase()
		)
	)
		errors.push('Такой заголовок уже есть')
	if (!checkDate(date) || (updated && (!checkDate(updated) || updated < date)))
		errors.push('Проверьте даты публикации и обновления')
	if (coverImage !== coverPath(slug))
		errors.push(`Ожидается обложка ${coverPath(slug)}`)
	if (!tests.length || new Set(tests).size !== tests.length)
		errors.push('Заполните tests без повторов')
	for (const id of tests)
		if (!getQuiz(id)) errors.push(`Неизвестный тест ${id}`)

	const tree = remark().use(gfm).parse(content)
	const cards = new Set<string>()
	if (!tree.children.some(n => n.type === 'heading' && n.depth === 2))
		errors.push('Нужны подзаголовки второго уровня')
	visit(tree, node => {
		if (node.type === 'html' || (node.type === 'heading' && node.depth === 1))
			errors.push('Уберите HTML и H1 из Markdown')
		if (node.type === 'link' || node.type === 'definition') {
			const path = node.url.split(/[?#]/)[0]
			if (path.startsWith('/tests/') && !getQuiz(path.slice(7)))
				errors.push(`Неизвестный тест ${path}`)
			if (
				path.startsWith('/blog/') &&
				!posts.some(p => p.slug === path.slice(6))
			)
				errors.push(`Не найдена статья ${path}`)
			if (!/^(https?:\/\/|\/(?!\/)|#)/i.test(node.url))
				errors.push(`Проверьте ссылку ${node.url}`)
		}
		if (node.type !== 'paragraph' || node.children.length !== 1) return
		const child = node.children[0]
		if (child.type !== 'text' || !child.value.startsWith('/tests/')) return
		const id = child.value.slice(7)
		if (!tests.includes(id) || cards.has(id))
			errors.push(`Проверьте карточку ${id} и список tests`)
		cards.add(id)
	})
	if (!cards.has(tests[0]))
		errors.push('Нужен отдельный абзац со ссылкой на основной тест')
	if (errors.length) throw new Error(`${slug}\n${errors.join('\n')}`)
}

async function main() {
	const [command, slug, arg, ...scene] = process.argv.slice(2)
	const posts = getAllPosts()
	if (command === 'check') {
		for (const post of posts) {
			checkPost(post, posts)
			const file = `public${post.coverImage}`
			const meta = await sharp(file).metadata()
			if (meta.format !== 'webp' || meta.width !== 1600 || meta.height !== 900)
				throw new Error(`${file} должен быть WebP 1600×900`)
		}
		console.log(`Проверены статьи и обложки: ${posts.length}`)
		return
	}
	if (!slug || !validSlug.test(slug))
		throw new Error('Укажите slug латиницей через дефис')
	const file = `_posts/${slug}.md`
	const cover = `public${coverPath(slug)}`
	const dir = `.cache/blog-drafts/${slug}`
	const draft = `${dir}/post.md`
	if (existsSync(file) || existsSync(cover))
		throw new Error(`${slug} уже используется`)
	if (command === 'new') {
		const quiz = getQuiz(arg)
		if (!quiz || !scene.join(' ').trim())
			throw new Error('pnpm blog:new <slug> <тест> "<сцена обложки>"')
		const palette = Object.values(CATEGORY_UI)
			.map(c => c.color)
			.join(', ')
		const prompt = `Create an original 16:9 edge-to-edge editorial photomontage in the visual style of the reference.
New scene: ${scene.join(' ')}.
Large candid black and white photographic cutout of a fictional adult interacting with oversized playful geometric paper shapes, expressive illustrated faces with near-black features. Fine risograph grain. Warm ivory ${PAPER}. Lead ink ${CATEGORY_UI[quiz.category].color}, choose 2–3 supporting flat inks from ${palette}. Strong silhouette readable at thumbnail size. Keep key details inside the central 85%. Vary the person, pose and composition from the reference. No text, letters, numbers, gradients, frames, logos or watermarks.`
		mkdirSync(dir, { recursive: true })
		if (existsSync(draft) || existsSync(`${dir}/prompt.txt`))
			throw new Error(`Продолжите черновик в ${dir}`)
		writeFileSync(
			draft,
			`---
title: 'TODO'
coverImage: '${coverPath(slug)}'
excerpt: 'TODO'
date: '${today}'
tests: ['${quiz.slug}']
---

TODO

## TODO

[${quiz.title}](/tests/${quiz.slug})

## TODO

/tests/${quiz.slug}
`,
			{ flag: 'wx' }
		)
		writeFileSync(`${dir}/prompt.txt`, prompt, { flag: 'wx' })
		console.log(`${draft}\n${dir}/prompt.txt\nРубрика: ${quiz.category}`)
		return
	}
	if (command !== 'prepare' || !arg)
		throw new Error('pnpm blog:prepare <slug> <путь к изображению>')
	const raw = readFileSync(draft, 'utf8')
	checkPost(parsePost(slug, raw), posts)
	const image = sharp(arg).autoOrient()
	const { width, height } = await image.metadata()
	if (width < 1600 || height < 900 || Math.abs(width / height - 16 / 9) > 0.05)
		throw new Error('Нужна горизонтальная обложка 16:9 от 1600×900')
	const webp = await image
		.resize(1600, 900)
		.webp({ quality: 84, effort: 6 })
		.toBuffer()
	mkdirSync('public/images/blog', { recursive: true })
	writeFileSync(cover, webp, { flag: 'wx' })
	try {
		writeFileSync(file, raw, { flag: 'wx' })
	} catch (err) {
		unlinkSync(cover)
		throw err
	}
	console.log(
		`Подготовлены ${file} и ${cover}. Проверьте /blog/${slug} локально.`
	)
}

main().catch(error => {
	console.error(error.message)
	process.exitCode = 1
})
