type Props = {
	/** Неподвижная картинка для тех, кто отключил анимацию */
	still: string
	/** Экран, которому хватает маленького файла */
	small: string
	webp: { small: string; large: string }
	avif: { small?: string; large: string }
}

/** Условие, которое понимает только WebKit: Safari и все браузеры на айфоне и айпаде */
const webkit = (screen = '') =>
	[1, 0]
		.map(value => `${screen}(-webkit-video-playable-inline: ${value})`)
		.join(', ')

/**
 * Файлы анимированной фигуры для <picture>. AVIF легче WebP в 6–14 раз, но WebKit
 * теряет прозрачность анимированного AVIF и рисует вокруг фигуры чёрный прямоугольник
 * (bugs.webkit.org/show_bug.cgi?id=275906). Поэтому ему WebP, и эти строки стоят раньше AVIF.
 * У неподвижного AVIF прозрачность в WebKit на месте.
 */
export function AnimatedSources({ still, small, webp, avif }: Props) {
	return (
		<>
			<source media='(prefers-reduced-motion: reduce)' srcSet={still} />
			<source media={webkit(`${small} and `)} srcSet={webp.small} />
			<source media={webkit()} srcSet={webp.large} />
			{avif.small && (
				<source type='image/avif' media={small} srcSet={avif.small} />
			)}
			<source type='image/avif' srcSet={avif.large} />
			{/* Старые браузеры, которые не знают AVIF. Большой WebP стоит в <img> */}
			<source media={small} srcSet={webp.small} />
		</>
	)
}
