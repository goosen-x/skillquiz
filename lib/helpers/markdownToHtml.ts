import { remark } from 'remark'
import { visit } from 'unist-util-visit'
import html from 'remark-html'
import gfm from 'remark-gfm'
import { getQuiz } from '@/lib/quiz/catalog'
import { formatDescription } from '@/lib/utils'
import { questionsLabel } from '@/lib/utils/pluralize'

function escapeHtml(s: string) {
	return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

/**
 * Абзац, в котором только адрес теста (`/tests/<slug>`), превращается в
 * карточку теста с кнопкой. Так в статье удобно звать пройти тест.
 */
function quizCard(slug: string): string | null {
	const quiz = getQuiz(slug)
	if (!quiz) return null
	return `<div class="not-prose my-8 rounded-3xl border bg-card p-5 sm:p-6">
	<p style="margin:0" class="text-xs font-semibold uppercase tracking-wide text-ink">Тест · ${quiz.minutes} мин · ${questionsLabel(quiz.questions.length)}</p>
	<p style="margin:0.5rem 0 0" class="font-heading text-xl font-bold leading-snug">${escapeHtml(quiz.title)}</p>
	<p style="margin:0.5rem 0 0" class="text-base text-muted-foreground">${escapeHtml(formatDescription(quiz.summary))}</p>
	<a href="/tests/${quiz.slug}" style="text-decoration:none;color:hsl(var(--primary-foreground))" class="control-hover mt-4 inline-flex h-11 cursor-pointer items-center rounded-[var(--radius)] border bg-primary px-5 text-sm font-semibold text-primary-foreground">Пройти тест</a>
</div>`
}

export default function markdownToHtml(markdown: string) {
	const headings: { id: string; title: string }[] = []
	const processor = remark().use(gfm).use(html, { sanitize: false })
	const tree = processor.parse(markdown)
	visit(tree, 'heading', heading => {
		if (heading.depth !== 2) return
		let title = ''
		visit(heading, node => {
			if (node.type === 'text' || node.type === 'inlineCode') title += node.value
			if (node.type === 'image') title += node.alt ?? ''
		})
		const id = `section-${headings.length + 1}`
		heading.data = { ...heading.data, hProperties: { id } }
		headings.push({ id, title })
	})
	const content = processor.stringify(tree)
		.toString()
		.replace(/<p>\/tests\/([a-z0-9-]+)<\/p>/g, (m, slug: string) => quizCard(slug) ?? m)
		.replace(/<a href="(https?:\/\/[^"]+)"/g, '<a href="$1" target="_blank" rel="noopener noreferrer"')
		.replace(/<table>/g, '<div style="overflow-x:auto;margin:2rem 0"><table>')
		.replace(/<\/table>/g, '</table></div>')
	return { html: content, headings }
}
